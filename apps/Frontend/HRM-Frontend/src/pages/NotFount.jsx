import { Link } from "react-router-dom";
import { FiHome } from "react-icons/fi";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-center">
      <h1 className="text-6xl font-extrabold text-blue-600 mb-4">404</h1>
      <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
        Oops! The page you’re looking for doesn’t exist.
      </p>

      <Link
        to="/dashboard"
        className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-md hover:bg-blue-700 transition-all"
      >
        <FiHome className="w-5 h-5" />
        Go to Dashboard
      </Link>
    </div>
  );
}
