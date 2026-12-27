using System.ComponentModel.DataAnnotations;
using Aethera.Api.Data;
using Aethera.Api.Models;

namespace Aethera.Api.Endpoints;

public static class InquiriesEndpoints
{
    public static RouteGroupBuilder MapInquiriesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/inquiries")
            .WithTags("Inquiries")
            .RequireRateLimiting("inquiries-policy");

        group.MapPost("/", async (CreateInquiryRequest request, AetheraDbContext db, CancellationToken ct) =>
        {
            var name = request.Name?.Trim() ?? string.Empty;
            var email = request.Email?.Trim() ?? string.Empty;
            var message = request.Message?.Trim() ?? string.Empty;

            var context = new ValidationContext(new CreateInquiryRequest(name, email, message));
            var results = new List<ValidationResult>();
            if (!Validator.TryValidateObject(context.ObjectInstance, context, results, validateAllProperties: true))
            {
                return Results.BadRequest(new { error = "Invalid fields" });
            }

            var inquiry = new Inquiry
            {
                Reference = Guid.NewGuid(),
                Name = name,
                Email = email,
                Message = message,
                CreatedAtUtc = DateTime.UtcNow
            };

            db.Inquiries.Add(inquiry);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/inquiries/{inquiry.Reference}", new CreateInquiryResponse(inquiry.Reference));
        });

        return group;
    }
}
