/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        obsidian: '#0F1115',
        surface: '#181B22',
        surfaceElevated: '#1E222B',
        hairline: '#262A34',
        ink: '#F3F4F6',
        muted: '#9CA3AF',
        subtle: '#6B7280',
        amber: {
          focus: '#F5A623',
        },
        emerald: {
          soft: '#4ADE80',
        },
        coral: {
          warm: '#FB923C',
        },
        sky: {
          metric: '#60A5FA',
        },
        rose: {
          muted: '#F87171',
        },
      },
    },
  },
  plugins: [],
};
