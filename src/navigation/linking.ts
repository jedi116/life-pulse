export const linking = {
  prefixes: ["lifepulse://"],
  config: {
    screens: {
      Main: {
        screens: {
          CoachTab: {
            screens: {
              Coach: "coach",
              GoalDetail: "coach/goals/:goalId"
            }
          },
          LogTab: {
            screens: {
              Log: "log/:moduleId?"
            }
          }
        }
      }
    }
  }
};
