using back_end.DTOs.Books.Requests;
using back_end.Entities;
using back_end.Enums;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace back_end.Repositories.Implements;

public partial class BookRepository
{
    public Task<List<BookEntity>> SearchBooksAsync(SearchBooksRequest request) =>
        SearchPage(SearchQuery(request, deleted: false), request);

    public async Task<(List<BookEntity> Books, int TotalItems)> SearchDeletedBooksAsync(SearchBooksRequest request)
    {
        var query = SearchQuery(request, deleted: true);
        int total = await query.CountAsync();
        return (await SearchPage(query, request), total);
    }

    private static Task<List<BookEntity>> SearchPage(IQueryable<BookEntity> query, SearchBooksRequest request) =>
        query.Skip((request.PageNumber - 1) * request.PageSize).Take(request.PageSize).ToListAsync();

    private IQueryable<BookEntity> SearchQuery(SearchBooksRequest request, bool deleted)
    {
        var books = _context.Books.AsNoTracking().Where(book => book.IsDeleted == deleted);
        var categories = _context.BookCategories.Where(link => !link.IsDeleted &&
            link.Category!.IsActive && !link.Category.IsDeleted);
        if (request.Book.HasValue)
            books = books.Where(book => book.Status == request.Book);
        if (request.CategoryId.HasValue)
            books = books.Where(book => categories.Any(link => link.BookId == book.Id && link.CategoryId == request.CategoryId));
        if (!string.IsNullOrWhiteSpace(request.Publisher))
        {
            string publisher = request.Publisher.Trim().ToLowerInvariant();
            books = books.Where(book => book.Publisher != null && book.Publisher.ToLower() == publisher);
        }
        if (request.MinPrice.HasValue)
            books = books.Where(book => book.Price >= request.MinPrice);
        if (request.MaxPrice.HasValue)
            books = books.Where(book => book.Price <= request.MaxPrice);
        if (request.InStock.HasValue)
            books = books.Where(book => book.Inventories.Any(i => !i.IsDeleted && !i.Store!.IsDeleted &&
                i.AvailableQuantity > 0) == request.InStock.Value);

        string key = request.Key?.Trim() ?? "";
        if (key.Length > 0)
        {
            var terms = Regex.Matches(key, @"[\p{L}\p{M}\p{N}]+")
                .Select(match => match.Value).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
            // The trigrams operator compares each query word against the words of an indexed field.
            var matchingIds = _context.Database.SqlQuery<Guid>($"""
                SELECT "Id" AS "Value" FROM "Books" WHERE "SearchText" %> ANY ({terms})
                UNION ALL
                SELECT link."BookId" AS "Value" FROM "BookCategories" AS link
                JOIN "Categories" AS category ON category."Id" = link."CategoryId"
                WHERE NOT link."IsDeleted" AND NOT category."IsDeleted" AND category."IsActive"
                    AND category."Name" %> ANY ({terms})
                """);
            books = books.Where(book => matchingIds.Contains(book.Id));
        }

        var rows = books.Select(book => new
        {
            Book = book,
            Rating = book.Reviews.Where(r => !r.IsDeleted).Average(r => (decimal?)r.Ratting)
        });
        if (request.MinRating.HasValue)
            rows = rows.Where(row => row.Rating >= request.MinRating);
        if (request.MaxRating.HasValue)
            rows = rows.Where(row => row.Rating <= request.MaxRating);

        if (deleted && !request.SortBy.HasValue)
            return rows.OrderByDescending(row => row.Book.UpdatedAt.HasValue)
                .ThenByDescending(row => row.Book.UpdatedAt)
                .ThenByDescending(row => row.Book.Id).Select(row => row.Book);

        var ordered = request.SortBy switch
        {
            BookSearchSort.PriceAsc => rows.OrderBy(row => row.Book.Price),
            BookSearchSort.PriceDesc => rows.OrderByDescending(row => row.Book.Price),
            BookSearchSort.Newest => rows.OrderByDescending(row => row.Book.CreatedAt),
            BookSearchSort.BestSelling => rows.OrderByDescending(row => row.Book.OrderItems
                .Where(item => !item.Order.IsDeleted && item.Order.OrderStatus == OrderStatus.Completed)
                .Sum(item => (long)item.Quantity)),
            BookSearchSort.Rating => rows.OrderByDescending(row => row.Rating ?? 0m),
            _ when key.Length > 0 => rows
                .OrderByDescending(row => row.Book.Name.ToLower() == key.ToLower())
                .ThenByDescending(row => Math.Max(
                    EF.Functions.TrigramsWordSimilarity(key, EF.Property<string>(row.Book, "SearchText")),
                    categories.Where(link => link.BookId == row.Book.Id)
                        .Max(link => (float?)EF.Functions.TrigramsWordSimilarity(key, link.Category!.Name)) ?? 0f))
                .ThenByDescending(row => row.Book.Rank),
            _ => rows.OrderByDescending(row => row.Book.Rank)
        };
        return ordered.ThenBy(row => row.Book.Id).Select(row => row.Book);
    }
}
