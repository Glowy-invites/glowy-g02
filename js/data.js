/**
 * Wedding Invitation Data Configuration
 * Grace Zeyada & Theo Al-Ashi
 */
var weddingData = {
  couple: {
    groom: "Theo Brooks",
    bride: "Grace Parker",
    groomEn: "Theo",
    brideEn: "Grace",
    names: "Theo Brooks & Grace Parker",
    namesEn: "Theo & Grace",
    dateFormatted: "06/19/2027",
    fullDate: "June 19, 2027",
    countdownTarget: "2027-06-19T16:30:00-04:00",
    venue: "Boston Public Garden",
    city: "Boston, MA",
    subheading: "Together with their families",
    invitationMessage:
      "Theo Brooks invites you to celebrate his marriage to Grace Parker. We hope you’ll join us as we start this new chapter surrounded by the people we love most.",
  },

  rsvp: {
    heading: "RSVP",
    deadline: "May 27, 2027",
    deadlineText:
      "Please RSVP by May 27, 2027 so we can finalize our plans.",
  },

  footer: {
    quote: "We can’t wait to celebrate with you.",
    closing: "With love,",
    names: "Grace Parker & Theo Brooks",
    date: "June 19, 2027",
  },
};

if (typeof window !== "undefined") {
  window.weddingData = weddingData;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = weddingData;
}
