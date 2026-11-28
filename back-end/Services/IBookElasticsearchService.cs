using back_end.Documents;
using back_end.Entities;

namespace back_end.Services
{
    public interface IBookElasticsearchService
    {
        Task IndexBookAsync(BookEntity book);

        Task IndexListBooksAsync(List<BookEntity> books);

        Task DeleteBookAsync(Guid bookId);

        Task<bool> ExistsBookAsync(Guid bookId);

        Task<List<BookDocument>> SearchBooksAfterAsync(
            long? afterRank, Guid? afterBookId, int pageSize);
    }
}
