// Membership check and insertion must be one Redis operation: concurrent batches
// from tabs/devices must not both claim the same first impression.
export const RECORD_FEED_IMPRESSIONS = `
local now = tonumber(ARGV[1])
local ttl = tonumber(ARGV[2])
local maximum = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - ttl * 1000)
local added = {}
for i = 4, #ARGV do
  if redis.call('ZADD', KEYS[1], 'NX', now, ARGV[i]) == 1 then
    table.insert(added, ARGV[i])
  else
    redis.call('ZADD', KEYS[1], 'XX', now, ARGV[i])
  end
end
redis.call('ZREMRANGEBYRANK', KEYS[1], 0, -(maximum + 1))
redis.call('EXPIRE', KEYS[1], ttl)
return added
`;
