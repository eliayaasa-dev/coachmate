import React from "react";

/**
 * Props:
 * - color: "blue" | "green" | "red"
 * - className: کلاس‌های اضافی
 * - ...props: مثل onClick, type
 */
export const Button = ({ color = "blue", className = "", children, ...props }) => {
  let colorClasses = "";
  if (color === "blue") colorClasses = "bg-blue-500 hover:bg-blue-600";
  else if (color === "green") colorClasses = "bg-green-500 hover:bg-green-600";
  else if (color === "red") colorClasses = "bg-red-500 hover:bg-red-600";

  return (
    <button
      className={`rounded-xl px-4 py-2 text-white font-medium shadow-md transition-all duration-300 ${colorClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
