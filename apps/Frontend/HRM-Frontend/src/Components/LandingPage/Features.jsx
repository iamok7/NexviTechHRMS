import React from "react";
import { motion } from "framer-motion";
import {
  fadeIn,
  slideInFromLeft,
  slideInFromRight,
  staggerContainer,
  cardVariants,
} from "./animations";

const features = [
  {
    id: 1,
    title: "Customer Management",
    description:
      "Organize all customer information in one place with detailed profiles, interaction history, and preferences.",
    icon: (
      <svg
        className="w-8 h-8 text-indigo-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
  },
  {
    id: 2,
    title: "Sales Pipeline",
    description:
      "Visualize your sales process, track deals, and forecast revenue with our intuitive pipeline management.",
    icon: (
      <svg
        className="w-8 h-8 text-indigo-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
  },
  {
    id: 3,
    title: "Task Automation",
    description:
      "Automate repetitive tasks, follow-ups, and notifications to focus on what matters most - your customers.",
    icon: (
      <svg
        className="w-8 h-8 text-indigo-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
        />
      </svg>
    ),
  },
  {
    id: 4,
    title: "Analytics & Reporting",
    description:
      "Gain valuable insights with real-time analytics and customizable reports to drive data-driven decisions.",
    icon: (
      <svg
        className="w-8 h-8 text-indigo-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
  },
];

const Features = () => {
  return (
    <section id="features" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.h2
            className="text-base font-semibold text-indigo-600 tracking-wide uppercase"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
          >
            Powerful Features
          </motion.h2>
          <motion.p
            className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            custom={0.1}
          >
            Everything you need in one platform
          </motion.p>
          <motion.p
            className="mt-4 max-w-2xl text-xl text-gray-500 mx-auto"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            custom={0.2}
          >
            Swastic brings all your customer data together in one place to help
            you build stronger relationships and grow your business.
          </motion.p>
        </div>

        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.id}
              className="bg-gradient-to-b from-white to-gray-50 rounded-xl shadow-lg p-6 border border-gray-100 hover:border-indigo-200 transition-all duration-300 hover:shadow-xl"
              variants={cardVariants}
              custom={index * 0.1}
              whileHover={{ y: -10, transition: { duration: 0.2 } }}
            >
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={slideInFromLeft}
          >
            <div className="relative">
              <div className="absolute -top-6 -left-6 w-64 h-64 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
              <div className="relative rounded-2xl overflow-hidden shadow-xl border border-gray-200">
                <div className="bg-gray-800 p-4">
                  <div className="flex space-x-2 mb-4">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                  </div>
                  <div className="bg-gray-900 p-4 rounded-lg">
                    <div className="text-green-400 font-mono text-sm">
                      <span className="text-purple-400">const</span>{" "}
                      <span className="text-blue-400">customer</span> = {"{"}{" "}
                      <br />
                      <span className="ml-4">
                        name:{" "}
                        <span className="text-yellow-300">"Alex Johnson"</span>,
                      </span>{" "}
                      <br />
                      <span className="ml-4">
                        status:{" "}
                        <span className="text-green-400">"Premium"</span>,
                      </span>{" "}
                      <br />
                      <span className="ml-4">
                        lastContact: <span className="text-blue-400">new</span>{" "}
                        <span className="text-purple-400">Date</span>
                        ("2023-05-15"),
                      </span>{" "}
                      <br />
                      <span className="ml-4">
                        value: <span className="text-yellow-300">2499.99</span>,
                      </span>{" "}
                      <br />
                      <span className="ml-4">
                        tags: [
                        <span className="text-green-400">"high-value"</span>,{" "}
                        <span className="text-green-400">"tech"</span>]
                      </span>{" "}
                      <br />
                      {"}"};
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={slideInFromRight}
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Customizable for Your Business Needs
            </h3>
            <p className="text-gray-600 mb-6">
              Swastic provides a flexible platform that adapts to your unique
              business processes. Customize fields, workflows, and dashboards to
              match your specific requirements.
            </p>
            <ul className="space-y-4">
              <li className="flex items-start">
                <div className="flex-shrink-0 mt-1">
                  <div className="flex items-center justify-center h-6 w-6 rounded-md bg-indigo-500 text-white">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                </div>
                <p className="ml-3 text-gray-700">
                  Tailor the CRM to your sales process
                </p>
              </li>
              <li className="flex items-start">
                <div className="flex-shrink-0 mt-1">
                  <div className="flex items-center justify-center h-6 w-6 rounded-md bg-indigo-500 text-white">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                </div>
                <p className="ml-3 text-gray-700">
                  Integrate with your existing tools
                </p>
              </li>
              <li className="flex items-start">
                <div className="flex-shrink-0 mt-1">
                  <div className="flex items-center justify-center h-6 w-6 rounded-md bg-indigo-500 text-white">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                </div>
                <p className="ml-3 text-gray-700">
                  Scale as your business grows
                </p>
              </li>
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Features;
