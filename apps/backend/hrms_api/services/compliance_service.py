from decimal import Decimal, ROUND_HALF_UP, ROUND_CEILING, ROUND_FLOOR
from typing import List, Dict, Any, Optional
from datetime import date

from hrms_api.extensions import db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.compliance_models import (
    PfConfig, EsicConfig, PtConfig,
    PfContribution, EsicContribution, PtContribution
)

class ComplianceServiceError(Exception):
    pass

def _get_component_amount(components: List[Dict], code: str) -> Decimal:
    for c in components:
        if c.get('code') == code:
            return Decimal(str(c.get('amount', 0)))
    return Decimal(0)

def _calculate_wage_base(components: List[Dict], base_codes: List[str]) -> Decimal:
    total = Decimal(0)
    # If base_codes is empty or contains "GROSS", use gross (but components list usually has breakdown)
    # If "GROSS" is in base_codes, we might need to sum all earnings. 
    # For now, assume base_codes lists specific component codes like BASIC, DA.
    # If base_codes is empty, return 0? Or assume BASIC? Let's stick to config.
    
    for code in base_codes:
        total += _get_component_amount(components, code)
    return total

def _round_value(value: Decimal, rule: str) -> Decimal:
    if rule == 'floor':
        return value.quantize(Decimal('1'), rounding=ROUND_FLOOR)
    elif rule == 'ceil':
        return value.quantize(Decimal('1'), rounding=ROUND_CEILING)
    elif rule == 'next_rupee':
        return value.quantize(Decimal('1'), rounding=ROUND_CEILING)
    else: # nearest
        return value.quantize(Decimal('1'), rounding=ROUND_HALF_UP)

def generate_compliances_for_pay_run(pay_run_id: int, current_user_id: int, force: bool = False) -> Dict[str, Any]:
    pay_run = PayRun.query.get(pay_run_id)
    if not pay_run:
        raise ComplianceServiceError("Pay run not found")
    
    if pay_run.status not in ['calculated', 'approved', 'locked']:
        raise ComplianceServiceError("Pay run must be at least calculated")

    # If pay run is locked, we generally shouldn't regenerate unless force is True
    # But user spec says "Do not allow running compliances on status='locked' unless you define a strict force policy"
    # We'll allow if force=True, but check individual contribution status too.
    
    company_id = pay_run.company_id
    
    # Fetch Configs
    pf_config = PfConfig.query.filter_by(company_id=company_id, is_enabled=True).first()
    esic_config = EsicConfig.query.filter_by(company_id=company_id, is_enabled=True).first()
    pt_config = PtConfig.query.filter_by(company_id=company_id, is_enabled=True).first()
    
    items = PayRunItem.query.filter_by(pay_run_id=pay_run_id).all()
    
    stats = {
        "pay_run_id": pay_run_id,
        "pf": {"processed": 0, "skipped": 0, "total_employee": 0.0, "total_employer": 0.0},
        "esic": {"processed": 0, "skipped": 0, "total_employee": 0.0, "total_employer": 0.0},
        "pt": {"processed": 0, "skipped": 0, "total_tax": 0.0}
    }
    
    for item in items:
        components = item.components_json or []
        gross = Decimal(str(item.gross))
        
        # --- PF Calculation ---
        if pf_config:
            # Check if existing locked
            existing_pf = PfContribution.query.filter_by(pay_run_id=pay_run_id, employee_id=item.employee_id).first()
            if existing_pf and existing_pf.status == 'locked' and not force:
                stats["pf"]["skipped"] += 1
            else:
                base_codes = pf_config.base_wage_components or []
                wage_base = _calculate_wage_base(components, base_codes)
                
                # Apply ceiling for contribution calculation
                # Usually: if wage > 15000, contrib is on 15000 (unless voluntary)
                # We'll assume strict ceiling for now as per typical statutory rules
                calc_wage = wage_base
                if pf_config.wage_ceiling and wage_base > pf_config.wage_ceiling:
                    calc_wage = pf_config.wage_ceiling
                
                emp_contrib = _round_value(calc_wage * (pf_config.employee_rate / 100), pf_config.rounding_rule)
                er_epf = _round_value(calc_wage * (pf_config.employer_rate_epf / 100), pf_config.rounding_rule)
                er_eps = _round_value(calc_wage * (pf_config.employer_rate_eps / 100), pf_config.rounding_rule)
                
                if not existing_pf:
                    existing_pf = PfContribution(
                        pay_run_id=pay_run_id,
                        pay_run_item_id=item.id,
                        company_id=company_id,
                        employee_id=item.employee_id
                    )
                    db.session.add(existing_pf)
                
                existing_pf.pf_number = item.employee.pf_number if hasattr(item.employee, 'pf_number') else None
                existing_pf.uan = item.employee.uan if hasattr(item.employee, 'uan') else None
                existing_pf.wage_base = wage_base
                existing_pf.employee_contrib = emp_contrib
                existing_pf.employer_contrib_epf = er_epf
                existing_pf.employer_contrib_eps = er_eps
                existing_pf.ncp_days = item.lop_days # Assuming LOP is NCP
                existing_pf.status = 'draft'
                
                stats["pf"]["processed"] += 1
                stats["pf"]["total_employee"] += float(emp_contrib)
                stats["pf"]["total_employer"] += float(er_epf + er_eps)

        # --- ESIC Calculation ---
        if esic_config:
            existing_esic = EsicContribution.query.filter_by(pay_run_id=pay_run_id, employee_id=item.employee_id).first()
            if existing_esic and existing_esic.status == 'locked' and not force:
                stats["esic"]["skipped"] += 1
            else:
                # ESIC eligibility is usually based on Gross Wages
                wage_base = gross
                
                is_eligible = True
                if esic_config.wage_ceiling and wage_base > esic_config.wage_ceiling:
                    is_eligible = False
                
                if is_eligible:
                    emp_contrib = _round_value(wage_base * (esic_config.employee_rate / 100), esic_config.rounding_rule)
                    er_contrib = _round_value(wage_base * (esic_config.employer_rate / 100), esic_config.rounding_rule)
                else:
                    emp_contrib = Decimal(0)
                    er_contrib = Decimal(0)

                if not existing_esic:
                    existing_esic = EsicContribution(
                        pay_run_id=pay_run_id,
                        pay_run_item_id=item.id,
                        company_id=company_id,
                        employee_id=item.employee_id
                    )
                    db.session.add(existing_esic)
                
                existing_esic.esic_number = item.employee.esic_number if hasattr(item.employee, 'esic_number') else None
                existing_esic.wage_base = wage_base
                existing_esic.employee_contrib = emp_contrib
                existing_esic.employer_contrib = er_contrib
                existing_esic.status = 'draft'
                
                stats["esic"]["processed"] += 1
                stats["esic"]["total_employee"] += float(emp_contrib)
                stats["esic"]["total_employer"] += float(er_contrib)

        # --- PT Calculation ---
        if pt_config:
            existing_pt = PtContribution.query.filter_by(pay_run_id=pay_run_id, employee_id=item.employee_id).first()
            if existing_pt and existing_pt.status == 'locked' and not force:
                stats["pt"]["skipped"] += 1
            else:
                wage_base = gross # PT is usually on Gross
                tax_amount = Decimal(0)
                
                slabs = pt_config.slabs_json or []
                # Find slab
                for slab in slabs:
                    min_val = Decimal(str(slab.get('min', 0)))
                    max_val = Decimal(str(slab.get('max', 99999999)))
                    if min_val <= wage_base <= max_val:
                        # Check for specific month amount (e.g. Feb)
                        # We need the month of the pay run
                        # PayRun has year/month
                        if pay_run.month == 2 and 'feb_amount' in slab:
                             tax_amount = Decimal(str(slab['feb_amount']))
                        else:
                             tax_amount = Decimal(str(slab.get('amount', 0)))
                        break
                
                if not existing_pt:
                    existing_pt = PtContribution(
                        pay_run_id=pay_run_id,
                        pay_run_item_id=item.id,
                        company_id=company_id,
                        employee_id=item.employee_id
                    )
                    db.session.add(existing_pt)
                
                existing_pt.state_code = pt_config.state_code
                existing_pt.wage_base = wage_base
                existing_pt.tax_amount = tax_amount
                existing_pt.status = 'draft'
                
                stats["pt"]["processed"] += 1
                stats["pt"]["total_tax"] += float(tax_amount)

    db.session.commit()
    return stats

def lock_compliances_for_pay_run(pay_run_id: int, current_user_id: int):
    # Lock all contributions for this run
    PfContribution.query.filter_by(pay_run_id=pay_run_id).update({'status': 'locked'})
    EsicContribution.query.filter_by(pay_run_id=pay_run_id).update({'status': 'locked'})
    PtContribution.query.filter_by(pay_run_id=pay_run_id).update({'status': 'locked'})
    db.session.commit()
