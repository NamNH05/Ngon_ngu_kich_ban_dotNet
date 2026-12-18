namespace EOffice.Api.Common;

public class BusinessException : Exception
{
    public ErrorCodeInfo ErrorCode { get; }

    public BusinessException(ErrorCodeInfo errorCode, string? message = null)
        : base(string.IsNullOrWhiteSpace(message) ? errorCode.DefaultMessage : message)
    {
        ErrorCode = errorCode;
    }
}
