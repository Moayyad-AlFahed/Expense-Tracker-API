using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace ExpenseTracker.Helpers;

public static class SearchHelper
{
    public static string NormalizeDigits(string input)
    {
        if (string.IsNullOrEmpty(input))
            return string.Empty;

        var sb = new StringBuilder(input.Length);
        foreach (var c in input)
        {
            if (c is >= '\u0660' and <= '\u0669')
                sb.Append((char)('0' + (c - '\u0660')));
            else if (c is >= '\u06F0' and <= '\u06F9')
                sb.Append((char)('0' + (c - '\u06F0')));
            else
                sb.Append(c);
        }

        return sb.ToString();
    }

    /// <summary>
    /// Strips grouping separators and currency clutter so values like "٥٬٠٠٠" or "5,000" parse.
    /// </summary>
    public static bool LooksLikeDate(string search)
    {
        if (string.IsNullOrWhiteSpace(search))
            return false;

        var n = NormalizeDigits(search.Trim());
        n = Regex.Replace(n, @"[\u200E\u200F\u202A-\u202E]", "");

        if (Regex.IsMatch(n, @"^\d{4}[/\-\.]\d{1,2}[/\-\.]\d{1,2}$"))
            return true;

        return Regex.IsMatch(n, @"\d{1,4}[/\-\.]\d{1,2}([/\-\.]\d{2,4})?");
    }

    public static bool TryParseDateSearch(string search, out DateTime date)
    {
        date = default;
        if (string.IsNullOrWhiteSpace(search))
            return false;

        var s = NormalizeDigits(search.Trim());
        s = Regex.Replace(s, @"[\u200E\u200F\u202A-\u202E]", "");
        s = Regex.Replace(s, @"\s+", " ").Trim();

        if (!LooksLikeDate(s) && !Regex.IsMatch(s, @"^\d{4}-\d{2}-\d{2}$"))
            return false;

        ReadOnlySpan<CultureInfo> cultures =
        [
            CultureInfo.InvariantCulture,
            CultureInfo.GetCultureInfo("en-US"),
            CultureInfo.GetCultureInfo("ar-SY"),
            CultureInfo.GetCultureInfo("ar-EG"),
        ];

        foreach (var culture in cultures)
        {
            if (DateTime.TryParse(
                    s,
                    culture,
                    DateTimeStyles.AllowWhiteSpaces | DateTimeStyles.AssumeLocal,
                    out date))
                return true;
        }

        string[] formats =
        [
            "dd/MM/yyyy", "d/M/yyyy", "dd/MM/yy", "d/M/yy",
            "dd-MM-yyyy", "d-M-yyyy", "dd-MM-yy",
            "dd.MM.yyyy", "d.M.yyyy",
            "yyyy/MM/dd", "yyyy-MM-dd",
            "MM/dd/yyyy", "M/d/yyyy",
        ];

        return DateTime.TryParseExact(
            s,
            formats,
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out date);
    }

    public static bool TryParseAmountSearch(string search, out decimal amount)
    {
        amount = 0;
        if (string.IsNullOrWhiteSpace(search))
            return false;

        if (LooksLikeDate(search))
            return false;

        var normalized = NormalizeDigits(search.Trim());
        normalized = Regex.Replace(normalized, @"[\u200E\u200F\u202A-\u202E]", "");
        normalized = Regex.Replace(normalized, @"[^\d.,\s]", " ");
        normalized = normalized
            .Replace("\u066C", "", StringComparison.Ordinal) // Arabic thousands separator ٬
            .Replace(",", "")
            .Replace(" ", "");

        var lastDot = normalized.LastIndexOf('.');
        var lastComma = normalized.LastIndexOf(',');
        if (lastDot >= 0 && lastComma >= 0)
        {
            var decimalSep = Math.Max(lastDot, lastComma);
            var intPart = normalized[..decimalSep].Replace(".", "").Replace(",", "");
            var fracPart = normalized[(decimalSep + 1)..].Replace(".", "").Replace(",", "");
            normalized = $"{intPart}.{fracPart}";
        }
        else
        {
            normalized = normalized.Replace(",", "").Replace(".", "");
        }

        if (string.IsNullOrEmpty(normalized))
            return false;

        return decimal.TryParse(
            normalized,
            NumberStyles.Number,
            CultureInfo.InvariantCulture,
            out amount);
    }

    public static string DigitsOnly(string search)
    {
        if (string.IsNullOrWhiteSpace(search))
            return string.Empty;

        var normalized = NormalizeDigits(search);
        return new string(normalized.Where(char.IsDigit).ToArray());
    }
}