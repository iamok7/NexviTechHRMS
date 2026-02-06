import React from "react";
import { motion } from "framer-motion";
import {
  fadeIn,
  slideInFromLeft,
  slideInFromRight,
  rotate,
} from "./animations";

const Hero = () => {
  return (
    <div className="relative bg-gradient-to-br from-indigo-50 to-white pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={slideInFromLeft}
          >
            <motion.h1
              className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 tracking-tight"
              variants={fadeIn}
            >
              Transform Your Customer Relationships with{" "}
              <span className="text-indigo-600">Swastic</span>
            </motion.h1>

            <motion.p
              className="mt-6 text-xl text-gray-600 max-w-2xl"
              variants={fadeIn}
              custom={0.2}
            >
              The all-in-one CRM platform designed to help businesses build
              meaningful connections, streamline processes, and drive growth.
            </motion.p>

            <motion.div
              className="mt-10 flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4"
              variants={fadeIn}
              custom={0.3}
            >
              <a
                href="#pricing"
                className="px-8 py-4 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
              >
                Get Started Free
              </a>
              <a
                href="#features"
                className="px-8 py-4 border border-transparent text-base font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 transition-colors duration-300"
              >
                See Features
              </a>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative"
            initial="hidden"
            animate="visible"
            variants={slideInFromRight}
          >
            <div className="relative">
              <div className="absolute -top-6 -right-6 w-64 h-64 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
              <div className="absolute top-0 -left-6 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
              <div className="absolute -bottom-8 right-20 w-60 h-60 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>

              <motion.div
                className="relative rounded-2xl bg-white shadow-xl overflow-hidden"
                variants={rotate}
              >
                <div className="p-6 bg-gradient-to-br from-indigo-500 to-purple-600">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex space-x-2">
                      <div className="w-3 h-3 rounded-full bg-red-400"></div>
                      <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                      <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    </div>
                    <div className="text-white text-sm font-medium">
                      Swastic Dashboard
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-lg p-4">
                    <div className="flex items-center mb-4">
                      <div className="bg-gray-200 border-2 border-dashed rounded-xl w-16 h-16" />
                      <div className="ml-4">
                        <div className="h-4 bg-indigo-200 rounded w-32 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-24"></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-indigo-50 p-3 rounded-lg">
                        <div className="h-3 bg-indigo-200 rounded w-full mb-2"></div>
                        <div className="h-8 bg-white rounded border border-indigo-100"></div>
                      </div>
                      <div className="bg-indigo-50 p-3 rounded-lg">
                        <div className="h-3 bg-indigo-200 rounded w-full mb-2"></div>
                        <div className="h-8 bg-white rounded border border-indigo-100"></div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-indigo-100 to-purple-100 p-3 rounded-lg">
                      <div className="h-3 bg-indigo-200 rounded w-1/2 mb-2"></div>
                      <div className="flex justify-between">
                        <div className="h-8 w-8 bg-white rounded-full border-2 border-indigo-300"></div>
                        <div className="h-8 w-8 bg-white rounded-full border-2 border-indigo-300"></div>
                        <div className="h-8 w-8 bg-white rounded-full border-2 border-indigo-300"></div>
                        <div className="h-8 w-8 bg-white rounded-full border-2 border-indigo-300 flex items-center justify-center">
                          <span className="text-indigo-600 font-bold">+3</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent"></div>
    </div>
  );
};

export default Hero;
