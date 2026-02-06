import React, { useState } from "react";
import { motion } from "framer-motion";
import { fadeIn, cardVariants } from "./animations";

const testimonials = [
  {
    id: 1,
    name: "Sarah Johnson",
    role: "Sales Director, TechCorp",
    content:
      "Swastic has transformed how our sales team operates. We've seen a 45% increase in closed deals and our customer satisfaction scores are at an all-time high. The automation features alone have saved us countless hours each week.",
    avatar: "SJ",
  },
  {
    id: 2,
    name: "Michael Chen",
    role: "CEO, GrowthStart",
    content:
      "As a startup, we needed a CRM that could grow with us. Swastic's flexibility and pricing made it the perfect choice. The onboarding was seamless, and the support team has been incredibly responsive to our needs.",
    avatar: "MC",
  },
  {
    id: 3,
    name: "Emma Rodriguez",
    role: "Marketing Manager, BrandVision",
    content:
      "The integration between our marketing tools and Swastic has been a game-changer. We now have a complete view of the customer journey, from first touch to sale. The reporting features give us actionable insights we didn't have before.",
    avatar: "ER",
  },
];

const Testimonials = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextTestimonial = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length);
  };

  const prevTestimonial = () => {
    setCurrentIndex(
      (prevIndex) => (prevIndex - 1 + testimonials.length) % testimonials.length
    );
  };

  return (
    <section
      id="testimonials"
      className="py-20 bg-gradient-to-b from-white to-indigo-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.h2
            className="text-base font-semibold text-indigo-600 tracking-wide uppercase"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
          >
            What Our Customers Say
          </motion.h2>
          <motion.p
            className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl"
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            custom={0.1}
          >
            Trusted by businesses worldwide
          </motion.p>
        </div>

        <div className="relative max-w-4xl mx-auto">
          <div className="overflow-hidden">
            <motion.div
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${currentIndex * 100}%)` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {testimonials.map((testimonial, index) => (
                <div key={testimonial.id} className="flex-shrink-0 w-full px-4">
                  <motion.div
                    className="bg-white rounded-xl shadow-lg p-8 border border-gray-100"
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    custom={index * 0.1}
                  >
                    <div className="flex items-center mb-6">
                      <div className="flex-shrink-0">
                        <div className="bg-indigo-100 w-16 h-16 rounded-full flex items-center justify-center">
                          <span className="text-indigo-700 font-bold text-xl">
                            {testimonial.avatar}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <h4 className="text-lg font-bold text-gray-900">
                          {testimonial.name}
                        </h4>
                        <p className="text-indigo-600">{testimonial.role}</p>
                      </div>
                    </div>
                    <blockquote className="text-gray-600 italic relative">
                      <div className="absolute top-0 left-0 text-5xl text-indigo-200 font-serif">
                        “
                      </div>
                      <p className="pl-8">{testimonial.content}</p>
                      <div className="absolute bottom-0 right-0 text-5xl text-indigo-200 font-serif">
                        ”
                      </div>
                    </blockquote>
                  </motion.div>
                </div>
              ))}
            </motion.div>
          </div>

          <div className="absolute top-1/2 left-0 right-0 flex justify-between transform -translate-y-1/2 px-4">
            <button
              onClick={prevTestimonial}
              className="bg-white rounded-full p-2 shadow-md hover:bg-indigo-50 transition-colors"
            >
              <svg
                className="h-6 w-6 text-indigo-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <button
              onClick={nextTestimonial}
              className="bg-white rounded-full p-2 shadow-md hover:bg-indigo-50 transition-colors"
            >
              <svg
                className="h-6 w-6 text-indigo-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </div>

          <div className="flex justify-center mt-8 space-x-2">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`w-3 h-3 rounded-full ${
                  index === currentIndex ? "bg-indigo-600" : "bg-gray-300"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8">
          <motion.div
            className="text-center p-6 bg-white rounded-xl shadow-lg border border-gray-100"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="text-5xl font-extrabold text-indigo-600 mb-2">
              98%
            </div>
            <div className="text-gray-900 font-medium">
              Customer Satisfaction
            </div>
          </motion.div>

          <motion.div
            className="text-center p-6 bg-white rounded-xl shadow-lg border border-gray-100"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            custom={0.1}
          >
            <div className="text-5xl font-extrabold text-indigo-600 mb-2">
              3.5x
            </div>
            <div className="text-gray-900 font-medium">Average ROI</div>
          </motion.div>

          <motion.div
            className="text-center p-6 bg-white rounded-xl shadow-lg border border-gray-100"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            custom={0.2}
          >
            <div className="text-5xl font-extrabold text-indigo-600 mb-2">
              10K+
            </div>
            <div className="text-gray-900 font-medium">Active Users</div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
