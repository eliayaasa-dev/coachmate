// src/pages/PlayerDashboard.jsx
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { Card, CardHeader, CardTitle, CardContent } from "../components/card";
import { Button } from "../components/Button";
import CheckboxItem from "../components/Checkbox";
import Chess_Royal from "../components/Chess_Royal";
import { toast } from "sonner";
import moment from "moment-jalaali";
import { LogOut } from "lucide-react";
moment.loadPersian({ dialect: "persian-modern", usePersianDigits: true });

export default function PlayerDashboard({ session, onLogout }) {
  const [player, setPlayer] = useState(null);
  const [plans, setPlans] = useState([]);
  const [progress, setProgress] = useState([]);
  const [activeTab, setActiveTab] = useState("plans");
  const [loading, setLoading] = useState(true);
  const [assistantMessages, setAssistantMessages] = useState([]);
const [assistantInput, setAssistantInput] = useState("");
//const [playerPGN, setPlayerPGN] = useState("");
const [pgnCompareResult, setPgnCompareResult] = useState([]);
const [selectedPlan, setSelectedPlan] = useState(null); // برای انتخاب برنامه‌ای که PGN مربی دارد
// برای تحلیل PGN
//const [playerPGNFile, setPlayerPGNFile] = useState(null);
//const [uploadedPGN, setUploadedPGN] = useState("");     // PGN بازیکن آپلود شده
const [playerPGN, setPlayerPGN] = useState("");  // PGN حرکات فعلی بازیکن


  // تاریخ امروز
  const today = moment();
  const jDate = today.format("jYYYY/jMM/jDD");
  const weekday = today.format("dddd");

  useEffect(() => {
    if (!session?.id) return;

    const fetchData = async () => {
      try {
        // بازیکن
        const { data: playerData, error: playerError } = await supabase
          .from("players")
          .select("*")
          .eq("user_id", session.id)
          .single();
        if (playerError) throw playerError;
        setPlayer(playerData);

        // برنامه‌های تمرینی
        const { data: plansData, error: plansError } = await supabase
          .from("trainingplans")
          .select("*")
          .eq("player_user_id", session.id);
        if (plansError) throw plansError;
        setPlans(plansData || []);

        // پیشرفت
        const { data: progressData, error: progressError } = await supabase
          .from("progress")
          .select("*")
          .eq("player_user_id", session.id);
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




const [playerPgn, setPlayerPgn] = useState("");

function parsePGN(pgn) {
  const game = new Chess();
  game.loadPgn(pgn);
  return game.history();
}

function compareMoves(coachPGN, playerPGN) {
  const coachMoves = parsePGN(coachPGN);
  const playerMoves = parsePGN(playerPGN);
  const maxLen = Math.max(coachMoves.length, playerMoves.length);

  return Array.from({ length: maxLen }).map((_, i) => ({
    move: i + 1,
    coach: coachMoves[i] || "-",
    player: playerMoves[i] || "-",
    match: coachMoves[i] === playerMoves[i],
  }));
}


// ذخیره فایل PGN بازیکن
const handleUploadPGN = (e) => {
  if (e.target.files.length === 0) return;
  setPlayerPGNFile(e.target.files[0]);
};

const handleComparePGN = async () => {
  if (!selectedPlan || !playerPGN) {
    toast.error("ابتدا برنامه مربی و فایل PGN بازیکن را انتخاب کنید");
    return;
  }

  try {
    const coachPGN = selectedPlan.pgn; // PGN مربی از جدول supabase

    const cleanMoves = (pgn) => {
  return pgn
    .replace(/\{[^}]*\}/g, "")       // حذف کامنت‌ها
    .replace(/\[[^\]]*\]/g, "")      // حذف هدرها
    .replace(/\d+\./g, "")           // حذف شماره حرکات
    .replace(/\r?\n/g, " ")          // تبدیل خط جدید به فاصله
    .trim()
    .split(/\s+/)
    .filter(m => m && !["1-0", "0-1", "1/2-1/2", "*"].includes(m));
};

    const coachMoves = cleanMoves(coachPGN);
    const playerMoves = cleanMoves(playerPGN); // 

    const maxLen = Math.max(coachMoves.length, playerMoves.length);
    const result = [];

    for (let i = 0; i < maxLen; i++) {
      result.push({
        move: i + 1,
        coach: coachMoves[i] || "-",
        player: playerMoves[i] || "-",
        match: coachMoves[i] === playerMoves[i],
      });
    }

    setPgnCompareResult(result);

  } catch (err) {
    console.error(err);
    toast.error("خطا در تحلیل PGN");
  }
};


const sendToAssistant = async () => {
  const message = assistantInput.trim();
  if (!message) return;

  // نمایش پیام کاربر
  setAssistantMessages((prev) => [
    ...prev,
    {
      role: "user",
      text: message,
    },
  ]);

  setAssistantInput("");

  try {
    const res = await fetch(
      "https://cloud.activepieces.com/api/v1/webhooks/lCr7FpZTFvODcDtHQWm70/sync",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: player?.user_id || null,
          message: message,
        }),
      }
    );

    console.log("STATUS:", res.status);

    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }

    // چون Response Type روی Raw هست، پاسخ متن ساده‌ست
    const reply = await res.text();

    console.log("RESPONSE TEXT:", reply);

    // نمایش پاسخ دستیار
    setAssistantMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text: reply.trim() || "پاسخ خالی از Activepieces دریافت شد",
      },
    ]);
  } catch (error) {
    console.error("ERROR:", error);

    setAssistantMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text: `❌ ${error.message}`,
      },
    ]);
  }
};



const comparePgns = () => {
  if (!coachPgn) {
    alert("PGN مربی هنوز لود نشده");
    return;
  }

  if (!playerPgn) {
    alert("بازیکن هنوز حرکتی انجام نداده");
    return;
  }

  const coachGame = new Chess();
  const playerGame = new Chess();

  coachGame.loadPgn(coachPgn);
  playerGame.loadPgn(playerPgn);

  const coachMoves = coachGame.history();
  const playerMoves = playerGame.history();

  const max = Math.max(coachMoves.length, playerMoves.length);

  const result = [];

  for (let i = 0; i < max; i++) {
    const c = coachMoves[i] || "-";
    const p = playerMoves[i] || "-";

    result.push({
      move: i + 1,
      coach: c,
      player: p,
      match: c === p
    });
  }

  setPgnCompareResult(result);
};

  
  const toggleDone = async (planId, exerciseName) => {
    try {
      const existing = progress.find(
        (p) => p.trainingplan_id === planId && p.exercise === exerciseName
      );

      if (existing) {
        const { error } = await supabase
          .from("progress")
          .update({ done: !existing.done })
          .eq("id", existing.id);

        if (error) throw error;

        setProgress((prev) =>
          prev.map((p) =>
            p.id === existing.id ? { ...p, done: !p.done } : p
          )
        );

        toast.success(!existing.done ? "تمرین انجام شد ✅" : "تمرین لغو شد ❌");
      } else {
        const { data, error } = await supabase
          .from("progress")
          .insert([
            {
              player_user_id: player.user_id,
              trainingplan_id: planId,
              exercise: exerciseName,
              done: true,
            },
          ])
          .select();

        if (error) throw error;

        setProgress((prev) => [...prev, data[0]]);
        toast.success("تمرین انجام شد ✅");
      }
    } catch (err) {
      console.error("خطا در آپدیت پیشرفت:", err.message);
      toast.error("خطایی رخ داد ❌");
    }
  };

  const getExerciseDone = (planId, exerciseName) => {
    const record = progress.find(
      (p) => p.trainingplan_id === planId && p.exercise === exerciseName
    );
    return record ? record.done : false;
  };

  const getPlanProgress = (planId) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan || !plan.exercises?.list?.length) return 0;
    const doneCount = plan.exercises.list.filter((ex) =>
      getExerciseDone(plan.id, ex.name)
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

  if (!player) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-red-100 font-vazir">
        <p className="text-lg font-bold text-red-600">بازیکن یافت نشد</p>
        <button type="button"
          onClick={onLogout}
          className="mt-4 bg-red-500 text-white px-6 py-3 rounded-xl shadow-md hover:bg-red-600 transition"
        >
          خروج
        </button>
      </div>
    );
  }




  return (
    <div
      dir="rtl"
      className="w-screen min-h-screen bg-gradient-to-br from-blue-100 to-blue-300 p-6 font-vazir"
    >
      <div className="flex justify-between items-center mb-6 flex-wrap">
        <h1 className="text-2xl font-bold text-gray-700">
          خوش آمدی، {player.first_name} {player.last_name} 👋
        </h1>
        <Button type="button"
          className="flex items-center gap-2 px-5 py-2 rounded-xl font-semibold text-white 
                     bg-gradient-to-r from-red-500 via-red-600 to-pink-500 
                     hover:from-red-600 hover:via-red-700 hover:to-pink-600 
                     shadow-lg hover:shadow-xl transition-all duration-200"
          onClick={onLogout}
        >
          <LogOut className="w-5 h-5" />
          خروج
        </Button>
      </div>

      {/* کارت تاریخ */}
      <Card className="mb-6 shadow-lg bg-white/80">
        <CardContent className="flex justify-between items-center">
          <p className="text-lg font-bold text-gray-700">{jDate}</p>
          <p className="text-lg text-gray-600">{weekday}</p>
        </CardContent>
      </Card>
      <Card className="mb-6 shadow-lg bg-white/80 ">
        <CardContent className="flex justify-center">
         <Chess_Royal onPgnChange={(pgn) => setPlayerPGN(pgn)} />


        </CardContent>
      </Card>

      {/* تب‌ها */}
      <div className="flex gap-4 mb-6 flex-wrap">
        <Button type="button"
          variant={activeTab === "plans" ? "default" : "outline"}
          onClick={() => setActiveTab("plans")}
        >
          برنامه‌های من
        </Button>
        <Button type="button"
          variant={activeTab === "progress" ? "default" : "outline"}
          onClick={() => setActiveTab("progress")}
        >
          پیشرفت من
        </Button>
        <Button
          type="button"
           variant={activeTab === "assistant" ? "default" : "outline"}
            onClick={() => setActiveTab("assistant")}
        >
         دستیار شخصی 🤖
        </Button>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {activeTab === "plans" &&
          (plans.length === 0 ? (
            <p className="text-gray-600 col-span-2">
              هیچ برنامه‌ای ثبت نشده است.
            </p>
          ) : (
            plans.map((plan) => (
              <Card
                key={plan.id}
                className="shadow-lg hover:shadow-2xl transition"
              >
                <CardHeader>
                  <CardTitle>{plan.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-1 text-sm text-gray-500">
                    تاریخ ثبت: {plan.created_at ? moment(plan.created_at).format("jYYYY/jMM/jDD HH:mm") : "-"}
                  </p>
                  <p className="mb-2">{plan.description}</p>
                  <p className="mb-2 font-semibold">
                    دسته‌بندی: {plan.exercises?.type}
                  </p>
                  <div className="space-y-2">
                    {plan.exercises?.list?.map((ex, idx) => (
                      <CheckboxItem
                        key={idx}
                        label={ex.name}
                        initialChecked={getExerciseDone(plan.id, ex.name)}
                        onChange={() => toggleDone(plan.id, ex.name)}
                      />
                    ))}
                  </div>

                  {/* 🔹 نمایش و دانلود PGN */}
                  {plan.pgn && (
                    <div className="mt-2 bg-slate-100 p-2 rounded">
                      <strong>PGN تمرین:</strong>
                      <pre className="text-sm overflow-x-auto">{plan.pgn}</pre>

                      <Button
                        variant="outline"
                        className="mt-2"
                        onClick={() => {
                          const blob = new Blob([plan.pgn], { type: "text/plain;charset=utf-8" });
                          const url = URL.createObjectURL(blob);
                          const link = document.createElement("a");
                          link.href = url;
                          link.download = `${plan.title.replace(/\s/g, "_")}.pgn`;
                          link.click();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        دانلود PGN
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          ))}

        {activeTab === "progress" &&
          (plans.length === 0 ? (
            <p className="text-gray-600 col-span-2">
              هیچ برنامه‌ای ثبت نشده است.
            </p>
          ) : (
            plans.map((plan) => (
              <Card
                key={plan.id}
                className="shadow-lg hover:shadow-2xl transition"
              >
                <CardHeader>
                  <CardTitle>{plan.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-2">{plan.description}</p>
                  <p className="mb-2 font-semibold">
                    پیشرفت: {getPlanProgress(plan.id)}%
                  </p>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-green-500 h-4 rounded-full transition-all duration-500"
                      style={{ width: `${getPlanProgress(plan.id)}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            ))
          ))}
        {activeTab === "assistant" && (
  <div className="space-y-6">

    {/* 🔹 بخش ۱: گفتگو با بات */}
    <Card className="shadow-lg bg-white/90">
      <CardHeader>
        <CardTitle>گفتگو با دستیار هوشمند 🤖</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="h-64 overflow-y-auto bg-gray-100 p-3 rounded-lg">
          {assistantMessages.map((m, i) => (
            <div
              key={i}
              className={`p-2 my-1 rounded ${
                m.role === "user"
                  ? "bg-blue-500 text-white ml-auto w-fit"
                  : "bg-gray-300 text-gray-800 mr-auto w-fit"
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            className="flex-1 border rounded-lg px-3 py-2"
            value={assistantInput}
            onChange={(e) => setAssistantInput(e.target.value)}
            placeholder="پیامت را بنویس…"
          />
          <Button type="button" onClick={sendToAssistant}>
            ارسال
          </Button>
        </div>
      </CardContent>
    </Card>

    {/* 🔹 بخش ۲: تحلیل و مقایسه PGN */}
<Card className="shadow-lg bg-white/90">
  <CardHeader>
    <CardTitle>تحلیل و مقایسه PGN ♟️</CardTitle>
  </CardHeader>

  <CardContent className="space-y-3">

    {/* انتخاب برنامه مربی */}
    <div>
      <label className="block mb-1 font-semibold">
        انتخاب برنامه برای تحلیل PGN:
      </label>

      <select
        className="border rounded-lg px-3 py-2 w-full"
        value={selectedPlan?.id || ""}
        onChange={(e) => {
          const plan = plans.find(p => String(p.id) === e.target.value);
          setSelectedPlan(plan || null);
          setPgnCompareResult([]);
        }}
      >
        <option value="">انتخاب برنامه</option>
        {plans.map(plan => (
          <option key={plan.id} value={plan.id}>
            {plan.title}
          </option>
        ))}
      </select>
    </div>

    {/* نمایش PGN بازیکن */}
    <div className="bg-gray-100 p-2 rounded text-sm">
      <strong>PGN بازیکن (فعلی):</strong>
      <pre className="overflow-x-auto whitespace-pre-wrap">
        {playerPGN || "هنوز حرکتی انجام نشده"}
      </pre>
    </div>

    {/* دکمه مقایسه */}
    <Button
      type="button"
      onClick={() => {
        if (!selectedPlan) {
          toast.error("ابتدا برنامه مربی را انتخاب کنید");
          return;
        }

        if (!selectedPlan.pgn) {
          toast.error("این برنامه PGN مربی ندارد");
          return;
        }

        if (!playerPGN) {
          toast.error("بازیکن هنوز حرکتی انجام نداده");
          return;
        }

        try {
          const cleanMoves = (pgn) =>
            pgn
              .replace(/\{[^}]*\}/g, "")   // حذف کامنت‌ها
              .replace(/\[[^\]]*\]/g, "")  // حذف هدرها
              .replace(/\d+\./g, "")       // حذف شماره حرکات
              .replace(/\r?\n/g, " ")
              .trim()
              .split(/\s+/)
              .filter(m => m && !["1-0", "0-1", "1/2-1/2", "*"].includes(m));

          const coachMoves = cleanMoves(selectedPlan.pgn);
          const playerMoves = cleanMoves(playerPGN);

          const maxLen = Math.max(coachMoves.length, playerMoves.length);
          const result = [];

          for (let i = 0; i < maxLen; i++) {
            const c = coachMoves[i] || "-";
            const p = playerMoves[i] || "-";

            result.push({
              move: i + 1,
              coach: c,
              player: p,
              match: c === p,
            });
          }

          setPgnCompareResult(result);
        } catch (err) {
          console.error(err);
          toast.error("خطا در تحلیل PGN");
        }
      }}
      className="mb-3"
    >
      مقایسه PGN مربی و بازیکن
    </Button>

    {/* جدول نتیجه */}
    {pgnCompareResult.length > 0 && (
      <div className="overflow-x-auto">
        <table className="w-full text-sm mt-3 border border-gray-300">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-1 border">حرکت</th>
              <th className="p-1 border">مربی</th>
              <th className="p-1 border">بازیکن</th>
              <th className="p-1 border">وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {pgnCompareResult.map((r, i) => (
              <tr key={i} className={r.match ? "bg-green-100" : "bg-red-100"}>
                <td className="p-1 border">{r.move}</td>
                <td className="p-1 border">{r.coach}</td>
                <td className="p-1 border">{r.player}</td>
                <td className="p-1 border">
                  {r.match ? "مطابق ✔️" : "انحراف ❌"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      </CardContent>
    </Card>


  </div>
)}



      </div>
    </div>
  );
}
