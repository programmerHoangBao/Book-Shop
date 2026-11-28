using back_end.Enums;

namespace back_end.DTOs.Books.Requests
{
    public class SearchBooksRequest
    {
        public string? Key { get; set; }

        public BookStatus? Book { get; set; }

        public bool? IsDeleted { get; set; }

        public Guid? CategoryId { get; set; }
        public string? Publisher { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public decimal? MinRating { get; set; }
        public decimal? MaxRating { get; set; }
        public bool? InStock { get; set; }
        public BookSearchSort? SortBy { get; set; }

        public int PageNumber { get; set; } = 1;

        public int PageSize { get; set; } = 10;
    }
}
