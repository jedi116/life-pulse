const crons = {
  nightlyMaintenance: {
    hourUTC: 8,
    minuteUTC: 0,
    description: "Lock entries, compute weekly scores, update streaks, and clean sync logs."
  }
};

export default crons;
