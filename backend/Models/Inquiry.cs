using System.ComponentModel.DataAnnotations;

namespace Aethera.Api.Models;

public sealed class Inquiry
{
    public Guid Reference { get; set; } = Guid.NewGuid();

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(10), MaxLength(3000)]
    public string Message { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

public sealed record CreateInquiryRequest(
    [property: Required, MaxLength(100)] string Name,
    [property: Required, EmailAddress, MaxLength(254)] string Email,
    [property: Required, MinLength(10), MaxLength(3000)] string Message
);

public sealed record CreateInquiryResponse(Guid Reference);
