export const linking = {
  prefixes: ["lifepulse://"],
  config: {
    screens: {
      Main: {
        screens: {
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

