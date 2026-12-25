import React from "react";
import { BrandLogo } from "@/components/BrandLogo";

const BrandHeader: React.FC = () => (
  <div className="mb-6 sm:mb-8 flex items-center">
    <BrandLogo size="lg" priority />
  </div>
);

export default BrandHeader;
