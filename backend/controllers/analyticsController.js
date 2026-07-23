import SymptomLog from "../models/SymptomLog.js";
import Illness from "../models/Illness.js";
import Symptom from "../models/Symptom.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { buildWhyTrending } from "../utils/whyTrending.js";

const rangeToDate = (range) => {
  const now = new Date();
  if (range === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (range === "year") return new Date(now.getFullYear(), 0, 1);
  return null; // "all"
};

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const trendOf = (current, previous) => {
  if (previous === 0) return current > 0 ? { percent: 100, direction: "up" } : { percent: 0, direction: "flat" };
  const percent = Math.round(((current - previous) / previous) * 100);
  return { percent: Math.abs(percent), direction: percent > 0 ? "up" : percent < 0 ? "down" : "flat" };
};

// @desc Top reported symptoms, optionally scoped to a time range
// @route GET /api/analytics/top-symptoms?range=month|year|all&limit=10
export const getTopSymptoms = asyncHandler(async (req, res) => {
  const range = req.query.range || "month";
  const limit = Math.min(Number(req.query.limit) || 10, 30);
  const since = rangeToDate(range);

  const match = since ? { createdAt: { $gte: since } } : {};

  const results = await SymptomLog.aggregate([
    { $match: match },
    { $unwind: "$symptoms" },
    { $group: { _id: "$symptoms", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: limit },
    { $project: { _id: 0, symptom: "$_id", count: 1 } },
  ]);

  res.status(200).json({ success: true, range, data: results });
});

// @desc "Today's report" — real, honest platform usage numbers with a
// day-over-day comparison. No fabricated statistics.
// @route GET /api/analytics/today-report
export const getTodayReport = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = daysAgo(1);
  startOfYesterday.setHours(0, 0, 0, 0);

  const [checksToday, checksYesterday, topSymptomToday, topIllnessToday] = await Promise.all([
    SymptomLog.countDocuments({ createdAt: { $gte: startOfToday } }),
    SymptomLog.countDocuments({ createdAt: { $gte: startOfYesterday, $lt: startOfToday } }),
    SymptomLog.aggregate([
      { $match: { createdAt: { $gte: startOfToday } } },
      { $unwind: "$symptoms" },
      { $group: { _id: "$symptoms", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 },
    ]),
    SymptomLog.aggregate([
      { $match: { createdAt: { $gte: startOfToday }, matchedIllness: { $ne: null } } },
      { $group: { _id: "$matchedIllness", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 },
    ]),
  ]);

  const trend = trendOf(checksToday, checksYesterday);

  res.status(200).json({
    success: true,
    data: {
      checksToday,
      checksYesterday,
      trend,
      topSymptomToday: topSymptomToday[0]?._id || null,
      topIllnessToday: topIllnessToday[0]?._id || null,
    },
  });
});

// @desc Illness overview — how many distinct conditions have ever been
// matched vs. currently trending (last 7 days), each with an honest
// week-over-week trend direction. No death/recovery/future-prediction
// numbers — those would be fabricated statistics attached to real
// disease names.
// @route GET /api/analytics/illness-overview
export const getIllnessOverview = asyncHandler(async (req, res) => {
  const last7 = daysAgo(7);
  const prev7Start = daysAgo(14);

  const [everMatched, currentlyTrending, thisWeekCounts, lastWeekCounts] = await Promise.all([
    SymptomLog.distinct("matchedIllness", { matchedIllness: { $ne: null } }),
    SymptomLog.distinct("matchedIllness", { matchedIllness: { $ne: null }, createdAt: { $gte: last7 } }),
    SymptomLog.aggregate([
      { $match: { matchedIllness: { $ne: null }, createdAt: { $gte: last7 } } },
      { $group: { _id: "$matchedIllness", count: { $sum: 1 } } },
    ]),
    SymptomLog.aggregate([
      { $match: { matchedIllness: { $ne: null }, createdAt: { $gte: prev7Start, $lt: last7 } } },
      { $group: { _id: "$matchedIllness", count: { $sum: 1 } } },
    ]),
  ]);

  const thisWeekMap = new Map(thisWeekCounts.map((r) => [r._id, r.count]));
  const lastWeekMap = new Map(lastWeekCounts.map((r) => [r._id, r.count]));

  const trending = currentlyTrending
    .map((name) => {
      const current = thisWeekMap.get(name) || 0;
      const previous = lastWeekMap.get(name) || 0;
      return { illness: name, casesThisWeek: current, ...trendOf(current, previous) };
    })
    .sort((a, b) => b.casesThisWeek - a.casesThisWeek);

  res.status(200).json({
    success: true,
    data: {
      totalEverDetected: everMatched.length,
      currentlyTrendingCount: currentlyTrending.length,
      trending,
    },
  });
});

// @desc Full detail for one illness — description + general educational
// info + real platform stats scoped to the selected range, plus honest
// context (weather/lifestyle factors) for why it may be trending.
// @route GET /api/analytics/illness/:name?range=month|year|all&city=Karachi
export const getIllnessDetail = asyncHandler(async (req, res) => {
  const name = req.params.name;
  const range = req.query.range || "month";
  const city = req.query.city || null;
  const illness = await Illness.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, "i") });
  if (!illness) {
    res.statusCode = 404;
    throw new Error("Illness not found");
  }

  const since = rangeToDate(range);
  const rangeMatch = since ? { createdAt: { $gte: since } } : {};
  const last7 = daysAgo(7);
  const prev7Start = daysAgo(14);

  const [totalAllTime, inRange, thisWeek, lastWeek] = await Promise.all([
    SymptomLog.countDocuments({ matchedIllness: illness.name }),
    SymptomLog.countDocuments({ matchedIllness: illness.name, ...rangeMatch }),
    SymptomLog.countDocuments({ matchedIllness: illness.name, createdAt: { $gte: last7 } }),
    SymptomLog.countDocuments({ matchedIllness: illness.name, createdAt: { $gte: prev7Start, $lt: last7 } }),
  ]);

  const whyTrending = await buildWhyTrending({ illness, city });

  res.status(200).json({
    success: true,
    data: {
      name: illness.name,
      category: illness.category,
      description: illness.description,
      generalInfo: illness.generalInfo,
      keySymptoms: illness.keySymptoms,
      symptomKeywords: illness.symptomKeywords,
      precautions: illness.precautions || [],
      avoidActions: illness.avoidActions || [],
      homeCareTips: illness.homeCareTips || [],
      whenToSeeADoctor: illness.whenToSeeADoctor || [],
      range,
      stats: {
        totalAllTime,
        casesInRange: inRange,
        rangeLabel: range === "month" ? "this month" : range === "year" ? "this year" : "all time",
        ...trendOf(thisWeek, lastWeek),
      },
      whyTrending,
      disclaimer:
        "These numbers reflect check-ins on this platform only, not real-world case counts. This is not a diagnosis — please see a doctor for confirmation and treatment.",
    },
  });
});

// @desc Full detail for one symptom — common causes + real reporting
// stats scoped to the selected range + honest duration breakdown, plus
// context for why it may be more common right now (e.g. weather).
// @route GET /api/analytics/symptom/:name?range=month|year|all&city=Karachi
export const getSymptomDetail = asyncHandler(async (req, res) => {
  const name = req.params.name;
  const range = req.query.range || "month";
  const city = req.query.city || null;
  const symptom = await Symptom.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, "i") });
  if (!symptom) {
    res.statusCode = 404;
    throw new Error("Symptom not found");
  }

  const since = rangeToDate(range);
  const rangeMatch = since ? { createdAt: { $gte: since } } : {};
  const last7 = daysAgo(7);
  const prev7Start = daysAgo(14);

  const [totalAllTime, inRange, thisWeek, lastWeek, durationAgg, linkedIllnesses] = await Promise.all([
    SymptomLog.countDocuments({ symptoms: symptom.name }),
    SymptomLog.countDocuments({ symptoms: symptom.name, ...rangeMatch }),
    SymptomLog.countDocuments({ symptoms: symptom.name, createdAt: { $gte: last7 } }),
    SymptomLog.countDocuments({ symptoms: symptom.name, createdAt: { $gte: prev7Start, $lt: last7 } }),
    SymptomLog.aggregate([
      { $match: { symptoms: symptom.name } },
      { $unwind: "$symptomsDetail" },
      { $match: { "symptomsDetail.name": symptom.name, "symptomsDetail.duration": { $ne: null } } },
      { $group: { _id: "$symptomsDetail.duration", count: { $sum: 1 } } },
      { $project: { _id: 0, duration: "$_id", count: 1 } },
    ]),
    Illness.find({ symptomKeywords: symptom.name }),
  ]);

  // Use whichever linked illness is most weather-sensitive to explain the "why"
  const weatherIllness = linkedIllnesses.find((i) => i.weatherSensitive) || linkedIllnesses[0] || null;
  const whyTrending = weatherIllness ? await buildWhyTrending({ illness: weatherIllness, city }) : null;

  res.status(200).json({
    success: true,
    data: {
      name: symptom.name,
      category: symptom.category,
      commonCauses: symptom.commonCauses || [],
      precautions: symptom.precautions || [],
      avoidActions: symptom.avoidActions || [],
      homeCareTips: symptom.homeCareTips || [],
      range,
      stats: {
        totalAllTime,
        casesInRange: inRange,
        rangeLabel: range === "month" ? "this month" : range === "year" ? "this year" : "all time",
        ...trendOf(thisWeek, lastWeek),
      },
      durationBreakdown: durationAgg,
      whyTrending,
      disclaimer:
        "Common causes are general educational information, not a diagnosis for any individual. Reporting numbers reflect this platform's check-ins only.",
    },
  });
});

// @desc Quick summary numbers for dashboard cards
// @route GET /api/analytics/summary
export const getAnalyticsSummary = asyncHandler(async (req, res) => {
  const since = rangeToDate("month");

  const [totalChecks, checksThisMonth, topSymptomAgg, topIllnessAgg] = await Promise.all([
    SymptomLog.countDocuments(),
    SymptomLog.countDocuments({ createdAt: { $gte: since } }),
    SymptomLog.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $unwind: "$symptoms" },
      { $group: { _id: "$symptoms", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 },
    ]),
    SymptomLog.aggregate([
      { $match: { createdAt: { $gte: since }, matchedIllness: { $ne: null } } },
      { $group: { _id: "$matchedIllness", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalChecks,
      checksThisMonth,
      topSymptomThisMonth: topSymptomAgg[0]?._id || null,
      topIllnessThisMonth: topIllnessAgg[0]?._id || null,
    },
  });
});
