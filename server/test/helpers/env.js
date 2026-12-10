/**
 * Test environment. Imported FIRST by every test file so config/env.js sees
 * these values when it is evaluated. No real database, cache, broker or AI
 * provider is contacted by the test suite.
 */
process.env.NODE_ENV = "test";
process.env.MONGO_URI ||= "mongodb://127.0.0.1:1/viatrip-test-unused";
process.env.JWT_ACCESS_SECRET = "test_access_secret";
process.env.JWT_REFRESH_SECRET = "test_refresh_secret";
process.env.REDIS_URL = "";
process.env.KAFKA_BROKERS = "";
// A fake key so the assistant counts as "configured"; the provider itself is
// replaced by a scripted fake in every test that reaches it.
process.env.AI_PROVIDER = "gemini";
process.env.GEMINI_API_KEY = "AIza-test-SECRET-should-never-leak";
process.env.ANTHROPIC_API_KEY = "sk-ant-test-SECRET-should-never-leak";
process.env.ASSISTANT_ENABLED = "true";
// High limits for the full-app tests; limiter behaviour is tested separately
// with small limits.
process.env.ASSISTANT_ANON_PER_MIN = "1000";
process.env.ASSISTANT_ANON_PER_DAY = "1000";
process.env.ASSISTANT_USER_PER_DAY = "1000";
process.env.ASSISTANT_DAILY_MAX_REQUESTS = "100000";
process.env.RATE_LIMIT_MAX_REQUESTS = "100000";
