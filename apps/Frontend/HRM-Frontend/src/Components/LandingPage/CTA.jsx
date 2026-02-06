import React from "react";
import { motion } from "framer-motion";
import { fadeIn, slideInFromLeft, slideInFromRight } from "./animations";

const CTA = () => {
  return (
    <section className="py-20 bg-gradient-to-r from-indigo-600 to-purple-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={slideInFromLeft}
          >
            <motion.h2
              className="text-3xl md:text-4xl font-extrabold text-white"
              variants={fadeIn}
            >
              Ready to transform your business?
            </motion.h2>
            <motion.p
              className="mt-4 text-xl text-indigo-100 max-w-2xl"
              variants={fadeIn}
              custom={0.1}
            >
              Join thousands of businesses using Swastic to build better
              customer relationships and drive growth.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={slideInFromRight}
          >
            <div className="bg-white rounded-xl shadow-xl p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Start your free 14-day trial
              </h3>
              <p className="text-gray-600 mb-6">
                No credit card required. Cancel anytime.
              </p>

              <form className="space-y-4">
                <div>
                  <label htmlFor="email" className="sr-only">
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Enter your email"
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-indigo-700 transition-colors font-medium"
                  >
                    Get Started Free
                  </button>
                </div>
              </form>

              <p className="mt-6 text-center text-gray-500 text-sm">
                By signing up, you agree to our{" "}
                <a href="#" className="text-indigo-600 hover:underline">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="#" className="text-indigo-600 hover:underline">
                  Privacy Policy
                </a>
                .
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default CTA;
