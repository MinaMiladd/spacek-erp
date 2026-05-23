/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        // ألوان Space K المقتبسة من الموقع
        brand: {
          green: "#10b981", // الأخضر بتاع اللوجو والزرار
          navy: "#0f172a", // الأزرق الغامق بتاع الفوتر
        },
      },
      borderRadius: {
        xl: "1rem", // عشان الكروت تطلع زي الموقع بالضبط
      },
    },
  },
  plugins: [],
};
