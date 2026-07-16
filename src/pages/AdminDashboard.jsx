// src/pages/AdminDashboard.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "../components/card";
import { Button } from "../components/Button";
import { Trash2,LogOut  } from "lucide-react";
import moment from "moment-jalaali";

moment.loadPersian({ dialect: "persian-modern", usePersianDigits: true });

export default function AdminDashboard({ session, onLogout }) {
  const [coaches, setCoaches] = useState([]);
  const [players, setPlayers] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState("coach"); // "coach" | "player" | "users"

  const [coachForm, setCoachForm] = useState({
    username: "",
    password: "",
    first_name: "",
    last_name: "",
    certificate: "",
    experience: "",
  });

  const [playerForm, setPlayerForm] = useState({
    username: "",
    password: "",
    first_name: "",
    last_name: "",
    age: "",
    level: "مقدماتی",
    coach_id: "",
  });

  // تاریخ امروز
  const today = moment();
  const jDate = today.format("jYYYY/jMM/jDD");
  const weekday = today.format("dddd");

  // بارگذاری مربی‌ها
  const loadCoaches = async () => {
    const { data, error } = await supabase.from("coaches").select("*");
    if (!error) setCoaches(data || []);
  };

  // بارگذاری بازیکن‌ها
  const loadPlayers = async () => {
    const { data, error } = await supabase.from("players").select("*");
    if (!error) setPlayers(data || []);
  };

  // بارگذاری کاربران
  const loadUsers = async () => {
    const { data, error } = await supabase.from("users").select("*");
    if (!error) setUsers(data || []);
  };

  useEffect(() => {
    loadCoaches();
    loadPlayers();
    loadUsers();
  }, []);

  // افزودن مربی
  const addCoach = async (e) => {
    e.preventDefault();

    if (!coachForm.username || !coachForm.password || !coachForm.first_name || !coachForm.last_name) {
      alert("لطفاً نام کاربری، رمز عبور و نام مربی را وارد کنید.");
      return;
    }

    const { data: userData, error: userError } = await supabase
      .from("users")
      .insert([{ username: coachForm.username.trim(), password: coachForm.password.trim(), role: "coach" }])
      .select()
      .single();

    if (userError) {
      alert("خطا در اضافه کردن کاربر مربی: " + userError.message);
      return;
    }

    const { error: coachError } = await supabase.from("coaches").insert([{
      user_id: userData.id,
      first_name: coachForm.first_name,
      last_name: coachForm.last_name,
      certificate: coachForm.certificate,
      experience: coachForm.experience,
    }]);

    if (coachError) {
      alert("خطا در اضافه کردن مربی: " + coachError.message);
      return;
    }

    alert("مربی با موفقیت اضافه شد!");
    setCoachForm({ username: "", password: "", first_name: "", last_name: "", certificate: "", experience: "" });
    loadCoaches();
    loadUsers();
  };

  // افزودن بازیکن
  const addPlayer = async (e) => {
    e.preventDefault();

    if (!playerForm.username || !playerForm.password || !playerForm.first_name || !playerForm.last_name || !playerForm.coach_id) {
      alert("لطفاً همه فیلدهای بازیکن را پر کنید و مربی را انتخاب کنید.");
      return;
    }

    const { data: userData, error: userError } = await supabase
      .from("users")
      .insert([{ username: playerForm.username.trim(), password: playerForm.password.trim(), role: "player" }])
      .select()
      .single();

    if (userError) {
      alert("خطا در اضافه کردن کاربر بازیکن: " + userError.message);
      return;
    }

    const { error: playerError } = await supabase.from("players").insert([{
      user_id: userData.id,
      first_name: playerForm.first_name,
      last_name: playerForm.last_name,
      age: parseInt(playerForm.age || "0", 10),
      level: playerForm.level,
      coach_user_id: playerForm.coach_id,
    }]);

    if (playerError) {
      alert("خطا در اضافه کردن بازیکن: " + playerError.message);
      return;
    }

    alert("بازیکن با موفقیت اضافه شد!");
    setPlayerForm({ username: "", password: "", first_name: "", last_name: "", age: "", level: "مقدماتی", coach_id: "" });
    loadPlayers();
    loadUsers();
  };

  // حذف کاربر
  const deleteUser = async (userId, role) => {
    if (role === "coach") {
      await supabase.from("coaches").delete().eq("user_id", userId);
    } else if (role === "player") {
      await supabase.from("players").delete().eq("user_id", userId);
    }
    await supabase.from("users").delete().eq("id", userId);

    loadCoaches();
    loadPlayers();
    loadUsers();
  };

  return (
    <div dir="rtl" className="w-screen min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-blue-300 font-vazir px-4 py-6">
  <div className="w-full max-w-5xl space-y-6">

    {/* کارت هدر */}
    <Card className="shadow-xl bg-white/90 backdrop-blur-md">
      <CardContent className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-gray-700"> ادمین عزیز خوش آمدید</h1>
        <Button
          className="flex items-center gap-2 px-5 py-2 rounded-xl font-semibold text-white 
                     bg-gradient-to-r from-red-500 via-red-600 to-pink-500 
                     hover:from-red-600 hover:via-red-700 hover:to-pink-600 
                     shadow-lg hover:shadow-xl transition-all duration-200"
          onClick={onLogout}
        >
          <LogOut className="w-5 h-5" />
          خروج
        </Button>
      </CardContent>
    </Card>


        {/* کارت تاریخ */}
        <Card className="mb-6 shadow-lg bg-white/80">
          <CardContent className="flex justify-between items-center">
            <p className="text-lg font-bold text-gray-700">{jDate}</p>
            <p className="text-lg text-gray-600">{weekday}</p>
          </CardContent>
        </Card>

        {/* تب‌ها */}
        <div className="flex gap-4 mb-6">
          <Button variant={activeTab === "coach" ? "default" : "outline"} onClick={() => setActiveTab("coach")}>افزودن مربی جدید</Button>
          <Button variant={activeTab === "player" ? "default" : "outline"} onClick={() => setActiveTab("player")}>افزودن بازیکن جدید</Button>
          <Button variant={activeTab === "users" ? "default" : "outline"} onClick={() => setActiveTab("users")}>مدیریت کاربران</Button>
        </div>

        {/* تب مربی */}
        {activeTab === "coach" && (
          <Card>
            <CardHeader><CardTitle>افزودن مربی</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addCoach} className="grid grid-cols-1 gap-4">
                <input type="text" placeholder="نام کاربری (کد ملی)" value={coachForm.username} onChange={(e) => setCoachForm({ ...coachForm, username: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"/>
                <input type="password" placeholder="رمز عبور" value={coachForm.password} onChange={(e) => setCoachForm({ ...coachForm, password: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"/>
                <input type="text" placeholder="نام" value={coachForm.first_name} onChange={(e) => setCoachForm({ ...coachForm, first_name: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"/>
                <input type="text" placeholder="نام خانوادگی" value={coachForm.last_name} onChange={(e) => setCoachForm({ ...coachForm, last_name: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"/>
                <input type="text" placeholder="مدرک" value={coachForm.certificate} onChange={(e) => setCoachForm({ ...coachForm, certificate: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"/>
                <input type="text" placeholder="سابقه" value={coachForm.experience} onChange={(e) => setCoachForm({ ...coachForm, experience: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"/>
                <Button type="submit" variant="blue" className="w-full">افزودن مربی</Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* تب بازیکن */}
        {activeTab === "player" && (
          <Card>
            <CardHeader><CardTitle>افزودن بازیکن</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addPlayer} className="grid grid-cols-1 gap-4">
                <input type="text" placeholder="نام کاربری (کد ملی)" value={playerForm.username} onChange={(e) => setPlayerForm({ ...playerForm, username: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-green-400"/>
                <input type="password" placeholder="رمز عبور" value={playerForm.password} onChange={(e) => setPlayerForm({ ...playerForm, password: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-green-400"/>
                <input type="text" placeholder="نام" value={playerForm.first_name} onChange={(e) => setPlayerForm({ ...playerForm, first_name: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-green-400"/>
                <input type="text" placeholder="نام خانوادگی" value={playerForm.last_name} onChange={(e) => setPlayerForm({ ...playerForm, last_name: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-green-400"/>
                <input type="number" placeholder="سن" value={playerForm.age} onChange={(e) => setPlayerForm({ ...playerForm, age: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-green-400"/>
                <select value={playerForm.level} onChange={(e) => setPlayerForm({ ...playerForm, level: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-green-400">
                  <option value="مقدماتی">مقدماتی</option>
                  <option value="متوسط">متوسط</option>
                  <option value="پیشرفته">پیشرفته</option>
                </select>
                <select value={playerForm.coach_id} onChange={(e) => setPlayerForm({ ...playerForm, coach_id: e.target.value })} className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-green-400">
                  <option value="">انتخاب مربی</option>
                  {coaches.map((c) => (
                    <option key={c.user_id} value={c.user_id}>{c.first_name} {c.last_name}</option>
                  ))}
                </select>
                <Button type="submit" variant="green" className="w-full">افزودن بازیکن</Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* تب کاربران */}
        {/* تب کاربران */}
{activeTab === "users" && (
  <Card>
    <CardHeader>
      <CardTitle>مدیریت کاربران</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="grid gap-3">
        {users
          .filter(user => user.role === "coach" || user.role === "player")
          .map((user) => {
            // پیدا کردن اطلاعات مربی یا بازیکن متناسب با این کاربر
            let fullName = user.username; // پیش‌فرض
            if (user.role === "coach") {
              const coach = coaches.find((c) => c.user_id === user.id);
              if (coach) fullName = `${coach.first_name} ${coach.last_name}`;
            } else if (user.role === "player") {
              const player = players.find((p) => p.user_id === user.id);
              if (player) fullName = `${player.first_name} ${player.last_name}`;
            }

            return (
              <div
                key={user.id}
                className="flex justify-between items-center border rounded-xl p-3 bg-white"
              >
                <div>
                  <p className="font-semibold">{fullName}</p>
                  <p className="text-sm text-gray-600">نقش: {user.role}</p>
                </div>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => {
                    if (window.confirm(`آیا از حذف ${fullName} مطمئن هستید؟`)) {
                      deleteUser(user.id, user.role);
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            );
          })}
      </div>
    </CardContent>
  </Card>
)}


      </div>
    </div>
  );
}
