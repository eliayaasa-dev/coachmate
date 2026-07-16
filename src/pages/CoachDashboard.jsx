// src/pages/CoachDashboard.jsx
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { Button } from "../components/Button";
import { Card, CardHeader, CardTitle, CardContent } from "../components/card";
import { LogOut } from "lucide-react";

import moment from "moment-jalaali";

moment.loadPersian({ dialect: "persian-modern", usePersianDigits: true });

const today = moment();
const jDate = today.format("jYYYY/jMM/jDD");
const weekday = today.format("dddd");
const now = moment().format("jYYYY/jMM/jDD HH:mm"); // تاریخ و زمان فعلی

export default function CoachDashboard({ session, onLogout }) {
  const [coach, setCoach] = useState(null);
  const [players, setPlayers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [progress, setProgress] = useState([]);
  const [activeTab, setActiveTab] = useState("players"); // players | plans
  const [loading, setLoading] = useState(true);

  const [newPlan, setNewPlan] = useState({
    title: "",
    description: "",
    exercises: { type: "شروع بازی", list: [] },
    exercisesInput: "", // رشته ورودی تمرین‌ها
    playerIds: [],
    pgn: "", // 🔹 فیلد PGN اضافه شد
  });

  // دریافت داده‌ها
  useEffect(() => {
    if (!session?.id) return;

    const fetchData = async () => {
      try {
        // مربی
        const { data: coachData, error: coachError } = await supabase
          .from("coaches")
          .select("*")
          .eq("user_id", session.id)
          .single();
        if (coachError) throw coachError;
        setCoach(coachData);

        // بازیکنان مربی
        const { data: playersData, error: playersError } = await supabase
          .from("players")
          .select("*")
          .eq("coach_user_id", coachData.user_id);
        if (playersError) throw playersError;
        setPlayers(playersData || []);

        // برنامه‌ها
        const { data: plansData, error: plansError } = await supabase
          .from("trainingplans")
          .select("*");
        if (plansError) throw plansError;
        setPlans(plansData || []);

        // پیشرفت‌ها
        const { data: progressData, error: progressError } = await supabase
          .from("progress")
          .select("*");
        if (progressError) throw progressError;
        setProgress(progressData || []);
      } catch (err) {
        console.error("خطا:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [session]);

  // افزودن برنامه جدید
  const addTrainingPlan = async (e) => {
    e.preventDefault();
    if (!newPlan.title || newPlan.playerIds.length === 0) {
      alert("لطفاً عنوان برنامه و حداقل یک بازیکن انتخاب کنید.");
      return;
    }

    // آرایه تمرین‌ها
    const exercisesList = newPlan.exercisesInput
      ? newPlan.exercisesInput.split("،").map(name => ({ name: name.trim() }))
      : [];

    try {
      for (const playerId of newPlan.playerIds) {
        const { error } = await supabase.from("trainingplans").insert([
          {
            coach_user_id: coach.user_id,
            player_user_id: playerId,
            title: newPlan.title,
            description: newPlan.description,
            exercises: { type: newPlan.exercises.type, list: exercisesList },
            pgn: newPlan.pgn || "", // 🔹 PGN ذخیره می‌شود
            created_at: now,
          },
        ]);
        if (error) throw error;
      }

      alert("برنامه با موفقیت اضافه شد!");
      setNewPlan({
        title: "",
        description: "",
        exercises: { type: "شروع بازی", list: [] },
        exercisesInput: "",
        playerIds: [],
        pgn: "", // 🔹 ریست کردن PGN
      });

      // بارگذاری مجدد برنامه‌ها
      const { data: plansData, error: plansError } = await supabase
        .from("trainingplans")
        .select("*");
      if (!plansError) setPlans(plansData || []);
    } catch (err) {
      console.error(err);
      alert("خطا در ذخیره برنامه: " + err.message);
    }
  };

  // حذف برنامه
  const deletePlan = async (planId) => {
    if (!confirm("آیا مطمئن هستید می‌خواهید این برنامه را حذف کنید؟")) return;
    const { error } = await supabase.from("trainingplans").delete().eq("id", planId);
    if (error) {
      alert("خطا در حذف برنامه: " + error.message);
      return;
    }
    setPlans(prev => prev.filter(p => p.id !== planId));
  };

  // محاسبه پیشرفت هر برنامه
  const getPlanProgress = (plan) => {
    if (!plan.exercises?.list?.length) return 0;
    const doneCount = plan.exercises.list.filter(ex => 
      progress.find(pv => pv.trainingplan_id === plan.id && pv.exercise === ex.name && pv.done)
    ).length;
    return Math.round((doneCount / plan.exercises.list.length) * 100);
  };

  if (loading) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-gray-100 font-vazir">
        <p className="text-lg font-bold text-gray-700">در حال بارگذاری...</p>
      </div>
    );
  }

  if (!coach) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-red-100 font-vazir">
        <p className="text-lg font-bold text-red-600">مربی یافت نشد</p>
        <button
          onClick={onLogout}
          className="mt-4 bg-red-500 text-white px-4 py-2 rounded-lg"
        >
          خروج
        </button>
      </div>
    );
  }

  return (
    <div dir="rtl" className="w-screen min-h-screen bg-gradient-to-br from-blue-100 to-blue-300 p-6 font-vazir flex justify-center">
      <div className="w-full max-w-4xl bg-white/90 backdrop-blur-md rounded-2xl shadow-xl p-6 space-y-6 mt-10">

        {/* هدر */}
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-700">
            خوش آمدی، {coach.first_name} {coach.last_name} 👋
          </h1>

          <button
            onClick={onLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white
                       bg-gradient-to-r from-red-500 via-red-600 to-pink-500
                       hover:from-red-600 hover:via-red-700 hover:to-pink-600
                       shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <LogOut className="w-5 h-5" />
            خروج
          </button>
        </div>

        <Card className="max-w-lg mx-auto my-6">
          <CardContent className="text-center space-y-4 font-vazir">
            <h2 className="text-2xl font-bold text-rose-600 drop-shadow-md">📅 امروز</h2>
            <p className="text-lg text-blue-600">
              {weekday} - {jDate}
            </p>
          </CardContent>
        </Card>

        {/* منو */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <Button
            variant={activeTab === "players" ? "default" : "outline"}
            onClick={() => setActiveTab("players")}
          >
            بازیکنان من
          </Button>
          <Button
            variant={activeTab === "plans" ? "default" : "outline"}
            onClick={() => setActiveTab("plans")}
          >
            برنامه تمرینی
          </Button>
        </div>

        <div className="w-full max-w-6xl space-y-6">
          {/* بازیکنان */}
          {activeTab === "players" && (
            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
              {players.length === 0 ? (
                <p className="text-gray-600">هیچ بازیکنی ثبت نشده است.</p>
              ) : (
                players.map(player => (
                  <div className="" key={player.id}>
                    <Card className="items-center">
                      <CardHeader>
                        <CardTitle>{player.first_name} {player.last_name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p>سن: {player.age}</p>
                        <p>سطح: {player.level}</p>
                      </CardContent>
                    </Card>
                  </div>
                ))
              )}
            </div>
          )}

          {/* برنامه تمرینی */}
          {activeTab === "plans" && (
            <>
              {/* فرم اضافه کردن برنامه */}
              <Card>
                <CardHeader>
                  <CardTitle>ایجاد برنامه تمرینی جدید</CardTitle>
                </CardHeader>
                <CardContent>
                  <form className="grid gap-3" onSubmit={addTrainingPlan}>
                    <input
                      type="text"
                      placeholder="عنوان برنامه"
                      value={newPlan.title}
                      onChange={e => setNewPlan({ ...newPlan, title: e.target.value })}
                      className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <textarea
                      placeholder="توضیحات"
                      value={newPlan.description}
                      onChange={e => setNewPlan({ ...newPlan, description: e.target.value })}
                      className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <select
                      value={newPlan.exercises.type}
                      onChange={e => setNewPlan({ ...newPlan, exercises: { ...newPlan.exercises, type: e.target.value } })}
                      className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                    >
                      <option value="شروع بازی">شروع بازی</option>
                      <option value="میانه بازی">میانه بازی</option>
                      <option value="پایان بازی">پایان بازی</option>
                    </select>
                    <textarea
                      placeholder="تمرین‌ها را با کاما جدا کنید"
                      value={newPlan.exercisesInput}
                      onChange={e => setNewPlan({ ...newPlan, exercisesInput: e.target.value })}
                      className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    {/* 🔹 PGN */}
                    <textarea
                      placeholder="PGN تمرین را اینجا وارد کنید"
                      value={newPlan.pgn}
                      onChange={e => setNewPlan({ ...newPlan, pgn: e.target.value })}
                      className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <select
                      multiple
                      value={newPlan.playerIds}
                      onChange={e =>
                        setNewPlan({
                          ...newPlan,
                          playerIds: Array.from(e.target.selectedOptions, opt => opt.value),
                        })
                      }
                      className="border rounded-xl px-4 py-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                    >
                      {players.map(player => (
                        <option key={player.id} value={player.user_id}>
                          {player.first_name} {player.last_name}
                        </option>
                      ))}
                    </select>

                    <Button type="submit" variant="blue">ذخیره برنامه</Button>
                  </form>
                </CardContent>
              </Card>

              <p className="text-xl font-extrabold text-purple-700 mb-6 drop-shadow-lg">
                برنامه‌های در حال اجرا...
              </p>

              {/* لیست برنامه‌ها */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plans.filter(plan => plan.coach_user_id === coach.user_id).length === 0 ? (
                  <p className="text-gray-600">هیچ برنامه‌ای ثبت نشده است.</p>
                ) : (
                  plans
                    .filter(plan => plan.coach_user_id === coach.user_id)
                    .map(plan => {
                      const player = players.find(p => p.user_id === plan.player_user_id);
                      const progressPercent = getPlanProgress(plan);

                      return (
                        <Card key={plan.id} className="shadow-lg hover:shadow-2xl transition relative">
                          <CardHeader className="flex justify-between items-center">
                            <CardTitle>{plan.title}</CardTitle>
                            <div className="flex gap-2 items-center">
                              <div className="px-2 py-1 bg-green-200 text-green-800 rounded-full text-sm font-semibold">
                                {progressPercent}% انجام شده
                              </div>
                              <button
                                onClick={() => deletePlan(plan.id)}
                                className="text-red-500 hover:text-red-700 transition"
                                title="حذف برنامه"
                              >
                                🗑️
                              </button>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <p className="mb-1"><strong>بازیکن:</strong> {player ? `${player.first_name} ${player.last_name}` : "نامشخص"}</p>
                            <p className="mb-1">{plan.description}</p>
                            <p className="mb-2 font-semibold">دسته‌بندی: {plan.exercises?.type}</p>
                            {plan.created_at && (
                              <p className="mb-2 text-sm text-gray-500">📌 ثبت شده در: {plan.created_at}</p>
                            )}

                            {/* نمایش تمرین‌ها */}
                            <div className="space-y-1">
                              {plan.exercises?.list?.map((ex, idx) => {
                                const done = progress.find(pv => pv.trainingplan_id === plan.id && pv.exercise === ex.name)?.done;
                                return (
                                  <div key={idx} className="flex justify-between items-center">
                                    <span>{ex.name}</span>
                                    <span className={`text-sm font-semibold ${done ? "text-green-600" : "text-gray-400"}`}>
                                      {done ? "✔️ انجام شده" : "❌ انجام نشده"}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            {/* 🔹 نمایش PGN */}
                            {plan.pgn && (
                              <div className="mt-2 bg-slate-100 p-2 rounded">
                                <strong>PGN تمرین:</strong>
                                <pre className="text-sm overflow-x-auto">{plan.pgn}</pre>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
