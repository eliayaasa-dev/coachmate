export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white">
      <h1 className="text-5xl font-bold">
        CoachMate
      </h1>

      <p className="text-xl mt-6 max-w-3xl text-center">
        اولین سامانه هوشمند آموزش شطرنج با هوش مصنوعی،
        تحلیل PGN، مدیریت تمرین و ارتباط حرفه‌ای بین مربی و بازیکن.
      </p>

      <a
        href="/login"
        className="mt-10 px-8 py-4 bg-blue-600 rounded-xl hover:bg-blue-700"
      >
        ورود به سامانه
      </a>
    </div>
  );
}