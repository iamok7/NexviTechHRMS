import React from "react";
import { motion } from "framer-motion";
import { fadeIn, cardVariants } from "./animations";

const plans = [
  {
    id: "starter",
    name: "Starter",
    price: "$29",
    period: "per month",
    description: "Perfect for small businesses getting started",
    features: [
      "Up to 1,000 contacts",
      "Basic CRM features",
      "Email support",
      "5GB storage",
      "Standard reporting",
    ],
    cta: "Get Started",
    popular: false,
  },
  {
    id: "professional",
    name: "Professional",
    price: "$79",
    period: "per month",
    description: "For growing businesses with advanced needs",
    features: [
      "Up to 10,000 contacts",
      "All CRM features",
      "Priority support",
      "50GB storage",
      "Advanced reporting",
      "Marketing automation",
      "Custom fields",
    ],
    cta: "Start Free Trial",
    popular: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For large organizations with complex requirements",
    features: [
      "Unlimited contacts",
      "All features included",
      "24/7 dedicated support",
      "Unlimited storage",
      "Custom reporting",
      "API access",
      "Single Sign-On (SSO)",
      "Custom integrations",
    ],
    cta: "Contact Sales",
    popular: false,
  },
];

const Pricing = () => {
  return (
    <section id="pricing" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.h2
            className="text-base font-semibold text-indigo-600 tracking-wide uppercase"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
          >
            Pricing
          </motion.h2>
          <motion.p
            className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            custom={0.1}
          >
            Simple, transparent pricing
          </motion.p>
          <motion.p
            className="mt-4 max-w-2xl text-xl text-gray-500 mx-auto"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            custom={0.2}
          >
            Choose the plan that works best for your team. All plans include a
            14-day free trial.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.id}
              className={`relative rounded-xl border ${
                plan.popular
                  ? "border-indigo-500 shadow-xl ring-1 ring-indigo-500 ring-opacity-10 transform scale-105 z-10"
                  : "border-gray-200 shadow-lg"
              }`}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              custom={index * 0.1}
              whileHover={{ y: -10, transition: { duration: 0.2 } }}
            >
              {plan.popular && (
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-indigo-600 text-white text-xs font-bold px-4 py-1 rounded-full">
                  Most Popular
                </div>
              )}

              <div className={`p-8 ${plan.popular ? "pt-12" : ""}`}>
                <h3 className="text-2xl font-bold text-gray-900">
                  {plan.name}
                </h3>
                <div className="mt-4 flex items-baseline">
                  <span className="text-4xl font-extrabold text-gray-900">
                    {plan.price}
                  </span>
                  <span className="ml-1 text-xl font-medium text-gray-500">
                    {plan.period}
                  </span>
                </div>
                <p className="mt-4 text-gray-600">{plan.description}</p>

                <ul className="mt-8 space-y-4">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start">
                      <div className="flex-shrink-0">
                        <svg
                          className="h-6 w-6 text-green-500"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                      <p className="ml-3 text-gray-700">{feature}</p>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <a
                    href={plan.id === "enterprise" ? "#contact" : "/signup"}
                    className={`block w-full text-center py-3 px-6 rounded-md shadow ${
                      plan.popular
                        ? "bg-indigo-600 text-white hover:bg-indigo-700"
                        : "bg-gray-100 text-gray-900 hover:bg-gray-200"
                    } font-medium transition-colors`}
                  >
                    {plan.cta}
                  </a>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <p className="text-gray-600">
            Need help deciding?{" "}
            <a
              href="#contact"
              className="text-indigo-600 font-medium hover:underline"
            >
              Contact our team
            </a>
          </p>
        </div>
      </div>
    </section>
  );
};

export default Pricing;
