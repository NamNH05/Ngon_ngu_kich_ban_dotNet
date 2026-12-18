using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace EOffice.Api.Common;

public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (BusinessException ex)
        {
            await WriteErrorAsync(context, (int)ex.ErrorCode.Status, ex.Message, ex.ErrorCode.Code);
        }
        catch (DbUpdateException ex)
        {
            _logger.LogError(ex, "Database constraint violation");
            await WriteErrorAsync(context, (int)HttpStatusCode.Conflict, ErrorCodes.Conflict.DefaultMessage, ErrorCodes.Conflict.Code);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await WriteErrorAsync(context, (int)HttpStatusCode.InternalServerError, ErrorCodes.InternalServerError.DefaultMessage, ErrorCodes.InternalServerError.Code);
        }
    }

    private static async Task WriteErrorAsync(HttpContext context, int statusCode, string message, string errorCode)
    {
        if (context.Response.HasStarted) return;
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/json; charset=utf-8";
        var payload = BaseResponse<object>.Fail(message, errorCode);
        await context.Response.WriteAsync(JsonSerializer.Serialize(payload, JsonOptions));
    }
}
