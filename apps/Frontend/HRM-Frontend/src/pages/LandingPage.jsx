import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/LandingPage/Navbar";
import Hero from "../Components/LandingPage/Hero";
import Features from "../Components/LandingPage/Features";
import Testimonials from "../Components/LandingPage/Testimonials";
import Pricing from "../Components/LandingPage/Pricing";
import CTA from "../Components/LandingPage/CTA";
import Footer from "../Components/LandingPage/Footer";

const LandingPage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const session = localStorage.getItem("authTokens");
    if (session) {
      navigate("/dashboard");
    }
  }, [navigate]);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Testimonials />
        <Pricing />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default LandingPage;
