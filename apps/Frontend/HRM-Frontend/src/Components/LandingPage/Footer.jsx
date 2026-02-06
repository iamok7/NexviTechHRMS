import React from "react";
import { motion } from "framer-motion";
import { fadeIn } from "./animations";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          <motion.div initial="hidden" animate="visible" variants={fadeIn}>
            <div className="flex items-center">
              <div className="bg-indigo-600 rounded-lg w-10 h-10 flex items-center justify-center">
                <span className="text-white font-bold text-xl">S</span>
              </div>
              <span className="ml-3 text-2xl font-bold text-white">
                SWASTIC
              </span>
            </div>
            <p className="mt-4 text-gray-400">
              The all-in-one CRM platform designed to help businesses build
              meaningful connections and drive growth.
            </p>
            <div className="mt-6 flex space-x-4">
              {[1, 2, 3, 4].map((item) => (
                <a
                  key={item}
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <span className="sr-only">Social {item}</span>
                  <svg
                    className="h-6 w-6"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.09.682-.218.682-.484 0-.236-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.155-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.268 2.75 1.026A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.026 2.747-1.026.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.933.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.16 22 16.416 22 12c0-5.523-4.477-10-10-10z" />
                  </svg>
                </a>
              ))}
            </div>
          </motion.div>

          {[
            {
              title: "Product",
              links: [
                { name: "Features", href: "#" },
                { name: "Pricing", href: "#" },
                { name: "Integrations", href: "#" },
                { name: "Roadmap", href: "#" },
                { name: "Changelog", href: "#" },
              ],
            },
            {
              title: "Resources",
              links: [
                { name: "Documentation", href: "#" },
                { name: "Guides", href: "#" },
                { name: "Blog", href: "#" },
                { name: "Support Center", href: "#" },
                { name: "API Status", href: "#" },
              ],
            },
            {
              title: "Company",
              links: [
                { name: "About Us", href: "#" },
                { name: "Careers", href: "#" },
                { name: "Contact Us", href: "#" },
                { name: "Partners", href: "#" },
                { name: "Legal", href: "#" },
              ],
            },
          ].map((section, index) => (
            <motion.div
              key={section.title}
              initial="hidden"
              animate="visible"
              variants={fadeIn}
              custom={(index + 1) * 0.1}
            >
              <h3 className="text-base font-semibold text-white uppercase tracking-wider">
                {section.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        <div className="border-t border-gray-800 py-10">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <motion.p
              className="text-gray-400"
              initial="hidden"
              animate="visible"
              variants={fadeIn}
            >
              &copy; {currentYear} Swastic CRM. All rights reserved.
            </motion.p>
            <motion.div
              className="mt-4 md:mt-0 flex space-x-6"
              initial="hidden"
              animate="visible"
              variants={fadeIn}
              custom={0.1}
            >
              <a
                href="#"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Privacy Policy
              </a>
              <a
                href="#"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Terms of Service
              </a>
              <a
                href="#"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Cookie Policy
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
