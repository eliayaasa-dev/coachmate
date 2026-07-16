// src/pages/LoginPage.jsx
import { useState } from "react";
import logo from "../assets/logo.png";
import { supabase } from "../supabaseClient";
import { User, Shield, Dumbbell } from "lucide-react"; // آیکون‌ها

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!username || !password || !role) {
      setError("لطفاً همه فیلدها را پر کنید.");
      return;
    }

    try {
      const { data, error } = await supabase
          .from("users")
        .select("*")
        .eq("username", username.trim())
        .eq("password", password.trim())
        .eq("role", role)
        .single();
  

      if (error || !data) {
        setError("نام کاربری یا رمز عبور اشتباه است");
        return;
      }
      onLogin(data);
    } catch (err) {
      console.error(err);
      setError("خطا در اتصال به پایگاه داده");
    }
  };
  return (
    <div className="w-screen h-screen flex items-center justify-center bg-gradient-to-br from-blue-200 via-blue-100 to-blue-300 font-vazir px-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md space-y-6 transform hover:scale-[1.01] transition duration-300">
        {/* لوگو */}
        <div className="flex justify-center">
          <img
            src={logo}
            alt="لوگو"
          className="w-28 h-28 object-contain rounded-full shadow-xl border-4 border-transparent bg-gradient-to-br from-yellow-400 via-yellow-300 to-yellow-500 p-1"
          />
        </div>

        {/* عنوان */}
       <h2 className="text-center text-3xl font-extrabold text-blue-600 tracking-wide">
         
          مربی‌یار
        </h2>

        {/* خطای ورود */}
        {error && (
          <p className="text-red-500 text-center text-sm font-medium bg-red-50 py-2 rounded-xl">
            {error}
          </p>
        )}

        {/* فرم */}
        <form className="w-full space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-right text-gray-600 mb-1 font-medium">
              کد ملی / نام کاربری
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400 transition duration-300"
              placeholder="مثلاً 1234567890"
            />
          </div>

          <div>
            <label className="block text-right text-gray-600 mb-1 font-medium">
              رمز عبور
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400 transition duration-300"
              placeholder="رمز عبور خود را وارد کنید"
            />
          </div>

          <div>
            <label className="block text-right text-gray-600 mb-1 font-medium">
              نقش خود را انتخاب کنید
            </label>
            <div className="relative">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-2 pr-10 text-right appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400 transition duration-300"
              >
                <option value="">انتخاب کنید</option>
                <option value="admin">ادمین </option>
                <option value="coach">مربی</option>
                <option value="player">بازیکن</option>
              </select>

              {/* آیکون کنار نقش */}
              {role === "admin" && (
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" />
              )}
              {role === "coach" && (
                <Dumbbell className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500" />
              )}
              {role === "player" && (
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-500" />
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-500 text-white py-3 rounded-xl font-semibold hover:bg-blue-600 active:bg-blue-700 transition-all duration-300 shadow-md"
          >
            ورود
          </button>
        </form>
      </div>
    </div>
  );
}
