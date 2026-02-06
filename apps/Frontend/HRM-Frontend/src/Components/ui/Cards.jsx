// // src/components/ui/Card.jsx
// export const Card = ({ title, icon, value, trend }) => {
//   return (
//     <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
//       <div className="flex items-center justify-between">
//         <div className="text-gray-500 dark:text-gray-400">{icon}</div>
//         <span className="text-sm text-green-500">{trend}</span>
//       </div>
//       <h3 className="mt-4 text-2xl font-bold text-gray-800 dark:text-white">
//         {value}
//       </h3>
//       <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
//     </div>
//   );
// };

export const Card = ({ title, icon, value, trend }) => {
  return (
    <div className="glass-card glass-card-hover p-6 rounded-3xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110">
        <div className="text-6xl text-slate-400 dark:text-slate-600">{icon}</div>
      </div>
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 rounded-2xl bg-white/50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 shadow-sm backdrop-blur-sm">
          {icon}
        </div>
        {trend && (
          <span className={`text-sm font-bold px-2 py-1 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400`}>
            {trend}
          </span>
        )}
      </div>
      <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
        {value}
      </h3>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">{title}</p>
    </div>
  );
};
