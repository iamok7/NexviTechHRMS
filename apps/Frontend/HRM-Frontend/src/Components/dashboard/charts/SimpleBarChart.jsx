import React from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend
} from 'recharts';
import { motion } from 'framer-motion';

const SimpleBarChart = ({ data, xKey, barKey, title, color = "#3B82F6", height = 300 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full h-full flex flex-col"
        >
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                {title}
            </h3>
            <div style={{ width: '100%', height: height }}>
                <ResponsiveContainer>
                    <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                            dataKey={xKey}
                            stroke="none"
                            tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                            tickLine={false}
                            axisLine={false}
                            dy={10}
                        />
                        <YAxis
                            stroke="none"
                            tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip
                            cursor={{ fill: '#f1f5f9', opacity: 0.6 }}
                            contentStyle={{
                                backgroundColor: '#ffffff',
                                borderRadius: '12px',
                                border: '1px solid #e2e8f0',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                                color: '#1e293b',
                                fontWeight: 600
                            }}
                            itemStyle={{ color: '#334155' }}
                        />
                        <Legend
                            wrapperStyle={{ paddingTop: '20px' }}
                            formatter={(value) => <span className="text-slate-500 font-semibold text-xs uppercase tracking-wider">{value}</span>}
                        />
                        <Bar
                            dataKey={barKey}
                            fill={color}
                            radius={[6, 6, 0, 0]}
                            animationDuration={1500}
                            barSize={32}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </motion.div>
    );
};

export default SimpleBarChart;