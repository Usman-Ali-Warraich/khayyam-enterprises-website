/* The people shown on each company page. A company with no people here shows no team section.

   To add someone: put the photo in images/team/ (square or portrait, at least 600 px wide)
   and copy this block into the right list. Leave out any line you do not have.
   Only add a photo or number the person has agreed to make public.

    {
      name: "", role: "", photo: "images/team/file-name.jpg",
      area: "",       // branch or area, for example "DHA Phase 8"
      degree: "",     // for example "PhD, Marketing"
      expertise: "",  // for example "Structural equation modelling, SPSS"
      bio: "",        // one or two sentences
      phone: "",      // with country code, for example "+92 300 0000000"
      whatsapp: "",   // same format
      linkedin: "", scholar: "", // full links
      facts: [["16+", "years of teaching"]],          // optional: turns the card into a full-width profile
      more: [["Education", ["PhD, Management Sciences"]]] // optional: opens under "Full profile"
    },
*/
window.KHAYYAM_TEAM = {
  construction: [],
  trader: [],
  bakery: [],
  consultancy: [
    {
      name: "Dr. Usman Ali Warraich", role: "Managing Director and Consultant", photo: "images/team/usman-ali-warraich.webp",
      degree: "PhD, Management Sciences. Postdoctoral research, Portugal.",
      bio: "Dr. Warraich leads the consultancy, teaches research methods, biostatistics, econometrics and business analytics at universities, and applies the same methods to projects in the pharmaceutical, financial and education sectors.",
      facts: [["16+", "years of university teaching"], ["20+", "academic institutions"], ["35", "publications and contributions"], ["200+", "research projects supervised or managed"]],
      linkedin: "https://www.linkedin.com/in/dr-usman-ali-warraich-phd-post-doc-91562328/", scholar: "https://scholar.google.com/citations?user=tpg1OCsAAAAJ&hl=en",
      more: [
        ["Education", ["Postdoctoral research in entrepreneurship, Polytechnic Institute of Lisbon, Portugal", "PhD in Management Sciences, University of Karachi"]],
        ["Current positions", ["Director, Research Facilitation Unit, Greenwich University", "Professor of Practice, Business Analytics, Bahria University Karachi Campus", "Associate Editor, KASBIT Business Journal"]],
        ["Earlier positions", ["Professor and Associate Professor, KASBIT", "Adjunct Professor, Institute of Business Management", "Head of Department, Business Administration, Indus University"]],
        ["Teaches at PhD and MPhil level", ["Advanced statistical modelling", "Advanced quantitative and research methods", "Biostatistics and epidemiology", "Econometrics", "Business analytics and forecasting"]],
        ["Workshops for faculty and researchers", ["R programming and RStudio", "Python for research", "SPSS and Stata", "SmartPLS", "Sampling, questionnaires and reliability tests", "Qualitative and mixed methods"]],
        ["Research areas", ["Healthcare and clinical research", "Leadership and internal marketing", "Consumer behaviour and marketing research", "Family firms and entrepreneurship", "Artificial intelligence in education and research"]]
      ]
    }
  ]
};
