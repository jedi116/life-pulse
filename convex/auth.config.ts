const authConfig = {
  providers: [
    {
      type: "customJwt",
      applicationID: "lifepulse",
      issuer: process.env.CLERK_JWT_ISSUER_DOMAIN ?? "https://your-clerk-domain.clerk.accounts.dev"
    }
  ]
};

export default authConfig;

