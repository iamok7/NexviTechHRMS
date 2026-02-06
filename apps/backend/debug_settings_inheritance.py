from hrms_api import create_app, db
from hrms_api.models.payroll.policies import PayrollHierarchySetting
from hrms_api.models.master import Designation, Company
from sqlalchemy import or_

app = create_app()

def test_inheritance():
    with app.app_context():
        # Setup Inputs simulating the request
        # Company: NexviTech
        company = Company.query.filter(Company.name.ilike("%NexviTech%")).first()
        cid = company.id
        
        # Designation: Analyst
        desig = Designation.query.filter_by(name="Analyst").first()
        desid = desig.id
        
        # Client: Randomized/Fake or just specific ID if known
        # Let's pretend we are querying for Client ID 5 (Alpha) and Dept ID 10 (IT)
        # Even if they don't exist, the ID is what matters for query
        clid = 5 
        did = 10 
        
        print(f"Testing Inheritance for: Company={cid}, Client={clid}, Dept={did}, Desig={desid}")
        
        # LOGIC COPIED FROM api (modified for script context)
        query = PayrollHierarchySetting.query.filter(PayrollHierarchySetting.company_id == int(cid))
    
        if clid:
            query = query.filter(or_(PayrollHierarchySetting.client_id == int(clid), PayrollHierarchySetting.client_id == None))
        else:
            query = query.filter(PayrollHierarchySetting.client_id == None)

        if did:
            query = query.filter(or_(PayrollHierarchySetting.department_id == int(did), PayrollHierarchySetting.department_id == None))
        else:
            query = query.filter(PayrollHierarchySetting.department_id == None)

        if desid:
            query = query.filter(or_(PayrollHierarchySetting.designation_id == int(desid), PayrollHierarchySetting.designation_id == None))
        else:
            query = query.filter(PayrollHierarchySetting.designation_id == None)

        candidates = query.all()
        print(f"Found {len(candidates)} candidates.")
        
        for c in candidates:
            print(f" - Candidate ID {c.id}: C={c.client_id}, D={c.department_id}, Desig={c.designation_id}")
            
        # Scoring
        best_setting = None
        best_score = -1
        
        target_clid = int(clid) if clid else None
        target_did = int(did) if did else None
        target_desid = int(desid) if desid else None
        
        for s in candidates:
            score = 0
            if target_desid and s.designation_id == target_desid:
                score += 4
            if target_did and s.department_id == target_did:
                score += 2
            if target_clid and s.client_id == target_clid:
                score += 1
                
            print(f"   -> Score for {s.id}: {score}")
            if score > best_score:
                best_score = score
                best_setting = s
        
        if best_setting:
            print(f"Winner: ID {best_setting.id} (Rules: {best_setting.rules.keys()})")
        else:
            print("No winner found.")

if __name__ == "__main__":
    test_inheritance()
