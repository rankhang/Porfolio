using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
namespace Web.Services;

public record Outlook(int Temperature, int? Rain);
public class Forecast(HttpClient http, IMemoryCache cache, ILogger<Forecast> log)
{
    public async Task<Outlook?> At(DateTimeOffset start)
    {
        try
        {
            var periods = await cache.GetOrCreateAsync("orlando-weather", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(15);
                // NWS hourly grid for downtown Orlando. No group details leave the server.
                using var stream = await http.GetStreamAsync("https://api.weather.gov/gridpoints/MLB/26,68/forecast/hourly");
                using var doc = await JsonDocument.ParseAsync(stream);
                return doc.RootElement.GetProperty("properties").GetProperty("periods").Clone();
            });
            return Read(periods, start);
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or JsonException or KeyNotFoundException or InvalidOperationException or FormatException)
        {
            log.LogWarning("Orlando forecast unavailable: {Reason}", e.Message); return null;
        }
    }
    public static Outlook? Read(JsonElement periods, DateTimeOffset start)
    {
        foreach (var p in periods.EnumerateArray())
        {
            if (start < p.GetProperty("startTime").GetDateTimeOffset() || start >= p.GetProperty("endTime").GetDateTimeOffset()) continue;
            var rain = p.GetProperty("probabilityOfPrecipitation").GetProperty("value");
            return new(p.GetProperty("temperature").GetInt32(), rain.ValueKind == JsonValueKind.Number ? rain.GetInt32() : null);
        }
        return null;
    }
}
