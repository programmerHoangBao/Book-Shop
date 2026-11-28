using back_end.Services;
using Microsoft.AspNetCore.Authorization;
using back_end.DTOs.Returns.Requests;
using Microsoft.AspNetCore.Mvc;

namespace back_end.Controllers
{
    [ApiController]
    [Route("api/returns")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public class ReturnController : ControllerBase
    {
        private readonly IReturnRequestService _returnRequestService;

        public ReturnController(IReturnRequestService returnRequestService)
        {
            _returnRequestService = returnRequestService;
        }

        [HttpPost("{returnRequestId:guid}/confirm")]
        public async Task<IActionResult> ConfirmAsync(Guid returnRequestId)
        {
            var response = await _returnRequestService.ConfirmAsync(returnRequestId);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("{returnRequestId:guid}/reject")]
        public async Task<IActionResult> RejectAsync(Guid returnRequestId, [FromBody] RejectReturnRequest request)
        {
            var response = await _returnRequestService.RejectAsync(returnRequestId, request);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("{returnRequestId:guid}/verify")]
        public async Task<IActionResult> VerifyAsync(Guid returnRequestId, [FromBody] VerifyReturnRequest request)
        {
            var response = await _returnRequestService.VerifyAsync(returnRequestId, request);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("{returnRequestId:guid}/refund/start")]
        public async Task<IActionResult> StartRefundAsync(Guid returnRequestId)
        {
            var response = await _returnRequestService.StartRefundAsync(returnRequestId);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("{returnRequestId:guid}/refund")]
        public async Task<IActionResult> RecordRefundAsync(Guid returnRequestId, [FromBody] RecordRefundRequest request)
        {
            var response = await _returnRequestService.RecordRefundAsync(returnRequestId, request);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("{returnRequestId:guid}/refund/fail")]
        public async Task<IActionResult> FailRefundAsync(Guid returnRequestId, [FromBody] FailRefundRequest request)
        {
            var response = await _returnRequestService.FailRefundAsync(returnRequestId, request);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("{returnRequestId:guid}/complete")]
        public async Task<IActionResult> CompleteAsync(Guid returnRequestId)
        {
            var response = await _returnRequestService.CompleteAsync(returnRequestId);
            return StatusCode(response.HttpStatus, response);
        }
    }
}
