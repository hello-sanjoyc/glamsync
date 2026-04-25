import express from "express";
import {
    flushCache,
    pingCheck,
    systemStats,
    getCountries,
    getTimezonesByCountry,
    getPlanFeaturesByPlan,
} from "../controllers/utility.controller.js";

const router = express.Router();

router.get("/flush", flushCache);
router.get("/ping", pingCheck);
router.get("/stats/system", systemStats);
router.get("/countries", getCountries);
router.get("/countries/timezones/:country_code", getTimezonesByCountry);
router.get("/plan-features", getPlanFeaturesByPlan);

export default router;
