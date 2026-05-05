/* ========================================
   FILE: schema.js
   ✅ All links verified and updated
======================================== */

const schemes = [
    {
        id: "pmvvy",
        level: "Central",
        minAge: 60,
        maxIncome: 200000,
        state: "ALL",
        name: "Pradhan Mantri Vaya Vandana Yojana",
        description: "Monthly pension scheme for senior citizens with assured returns and guaranteed interest rate",
        applyLink: "https://licindia.in/pradhan-mantri-vaya-vandana-yojana-plan-no.-856-uin-512g336v01-"
    },
    {
        id: "ignops",
        level: "Central",
        minAge: 60,
        maxIncome: 100000,
        state: "ALL",
        name: "Indira Gandhi National Old Age Pension Scheme",
        description: "Monthly pension for BPL senior citizens across India providing financial security",
        applyLink: "https://web.umang.gov.in/landing/department/national-social-assistance-programme-nsap.html"
    },
    {
        id: "rvy",
        level: "Central",
        minAge: 60,
        maxIncome: 100000,
        state: "ALL",
        name: "Rashtriya Vayoshri Yojana",
        description: "Free assistive devices like wheelchairs, hearing aids for elderly citizens with disabilities",
        applyLink: "https://scw.dosje.gov.in/rashtriya-vayoshri-yojana"
    },
    {
        id: "nps_senior",
        level: "Central",
        minAge: 60,
        maxIncome: 300000,
        state: "ALL",
        name: "National Pension Scheme for Senior Citizens",
        description: "Pension and retirement benefits with tax advantages and flexible investment options",
        applyLink: "https://enps.nps-proteantech.in/eNPS/NationalPensionSystem.html"
    },
    {
        id: "ayushman_senior",
        level: "Central",
        minAge: 70,
        maxIncome: 999999,
        state: "ALL",
        name: "Ayushman Bharat - Senior Citizens (70+)",
        description: "Free health insurance coverage up to Rs 5 lakhs for all senior citizens aged 70 and above with cashless treatment",
        applyLink: "https://pmjay.gov.in"
    },
    {
        id: "scss",
        level: "Central",
        minAge: 60,
        maxIncome: 999999,
        state: "ALL",
        name: "Senior Citizen Savings Scheme",
        description: "High interest savings scheme with guaranteed returns and tax benefits under Section 80C",
        applyLink: "https://www.indiapost.gov.in/Financial/Pages/Content/SCSS.aspx"
    },
    {
        id: "ka_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 120000,
        state: "Karnataka",
        name: "Karnataka Old Age Pension Scheme",
        description: "Monthly pension for elderly residents of Karnataka ensuring financial independence",
        applyLink: "https://sevasindhu.karnataka.gov.in"
    },
    {
        id: "ka_sandhya",
        level: "State",
        minAge: 65,
        maxIncome: 100000,
        state: "Karnataka",
        name: "Sandhya Suraksha Yojana",
        description: "Financial assistance scheme for senior citizens in Karnataka for daily needs",
        applyLink: "https://sevasindhu.karnataka.gov.in"
    },
    {
        id: "tn_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 150000,
        state: "Tamil Nadu",
        name: "Tamil Nadu Old Age Pension Scheme",
        description: "Monthly pension for senior citizens residing in Tamil Nadu with doorstep delivery",
        applyLink: "https://www.tnesevai.tn.gov.in"
    },
    {
        id: "tn_bus",
        level: "State",
        minAge: 60,
        maxIncome: 999999,
        state: "Tamil Nadu",
        name: "Free Bus Travel for Senior Citizens",
        description: "Free government bus travel across Tamil Nadu for unlimited journeys",
        applyLink: "https://mtcbus.tn.gov.in/Home/senior_citizen/18"
    },
    {
        id: "ts_aasara",
        level: "State",
        minAge: 65,
        maxIncome: 100000,
        state: "Telangana",
        name: "Aasara Pension Scheme",
        description: "Monthly pension for elderly citizens in Telangana with regular disbursement",
        applyLink: "https://ts.meeseva.telangana.gov.in"
    },
    {
        id: "ap_ysr",
        level: "State",
        minAge: 60,
        maxIncome: 120000,
        state: "Andhra Pradesh",
        name: "NTR Bharosa Pension Scheme (YSR Pension Kanuka)",
        description: "Monthly pension assistance of Rs 4000 for senior citizens in Andhra Pradesh at their doorstep",
        applyLink: "https://sspensions.ap.gov.in"
    },
    {
        id: "mh_shravan",
        level: "State",
        minAge: 65,
        maxIncome: 150000,
        state: "Maharashtra",
        name: "Shravan Bal Yojana",
        description: "Old age pension scheme for Maharashtra residents with regular payment system",
        applyLink: "https://aaplesarkar.mahaonline.gov.in"
    },
    {
        id: "kl_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 120000,
        state: "Kerala",
        name: "Kerala Old Age Pension Scheme",
        description: "Monthly pension for senior citizens in Kerala ensuring dignified living",
        applyLink: "https://welfarepension.lsgkerala.gov.in"
    },
    {
        id: "dl_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 100000,
        state: "Delhi",
        name: "Delhi Old Age Pension Scheme",
        description: "Monthly pension for elderly residents of Delhi with simplified application process",
        applyLink: "https://edistrict.delhigovt.nic.in"
    },
    {
        id: "wb_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 100000,
        state: "West Bengal",
        name: "West Bengal Old Age Pension",
        description: "Monthly pension scheme for senior citizens in West Bengal with door to door service",
        applyLink: "https://socialsecurity.wb.gov.in"
    },
    {
        id: "gj_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 120000,
        state: "Gujarat",
        name: "Gujarat Old Age Pension Scheme",
        description: "Financial assistance for elderly citizens in Gujarat ensuring social security",
        applyLink: "https://esamajkalyan.gujarat.gov.in"
    },
    {
        id: "rj_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 120000,
        state: "Rajasthan",
        name: "Rajasthan Old Age Pension Scheme",
        description: "Monthly pension for senior citizens in Rajasthan with timely disbursement",
        applyLink: "https://sso.rajasthan.gov.in"
    },
    {
        id: "up_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 100000,
        state: "Uttar Pradesh",
        name: "Uttar Pradesh Old Age Pension",
        description: "Monthly pension for elderly residents of UP ensuring basic financial support",
        applyLink: "https://sspy-up.gov.in"
    },
    {
        id: "mp_old_age",
        level: "State",
        minAge: 60,
        maxIncome: 120000,
        state: "Madhya Pradesh",
        name: "Madhya Pradesh Old Age Pension",
        description: "Financial assistance for senior citizens in MP with regular payment mechanism",
        applyLink: "https://socialsecurity.mp.gov.in"
    }
];