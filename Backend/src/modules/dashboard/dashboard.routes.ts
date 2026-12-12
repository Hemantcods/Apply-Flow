import express from "express";
import {
  Activity,
  Funnel,
  Summary,
  Timeseries,
  TopCompanies,
} from "./dashboard.controller";

const router = express.Router();

router.get("/summary", Summary);
router.get("/timeseries", Timeseries);
router.get("/activity", Activity);
router.get("/funnel", Funnel);
router.get("/top-companies", TopCompanies);

export default router;
