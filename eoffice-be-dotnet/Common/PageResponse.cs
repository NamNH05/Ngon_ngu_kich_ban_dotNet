namespace EOffice.Api.Common;

public class PageResponse<T>
{
    public List<T> Content { get; set; } = new();
    public int Page { get; set; }
    public int Size { get; set; }
    public long TotalElements { get; set; }
    public int TotalPages { get; set; }
    public bool First { get; set; }
    public bool Last { get; set; }

    public static PageResponse<T> From(List<T> content, int zeroBasedPage, int size, long totalElements)
    {
        var totalPages = size <= 0 ? 0 : (int)Math.Ceiling((double)totalElements / size);
        return new PageResponse<T>
        {
            Content = content,
            Page = zeroBasedPage + 1, // 1-based in PageResponse, matching eoffice-be PageResponse.from()
            Size = size,
            TotalElements = totalElements,
            TotalPages = totalPages,
            First = zeroBasedPage <= 0,
            Last = totalPages == 0 || zeroBasedPage >= totalPages - 1
        };
    }
}
