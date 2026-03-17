/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        'chat-user': '#000000',
        'chat-ai': '#F5F5F5',
        'chat-border': '#E5E5E5',
        'chat-success': '#22C55E',
        'chat-warning': '#F59E0B',
        'chat-error': '#EF4444',
        'chat-info': '#3B82F6',
      },
    },
  },
  plugins: [],
};
