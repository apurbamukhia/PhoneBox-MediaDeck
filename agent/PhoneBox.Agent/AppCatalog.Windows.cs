namespace PhoneBox.Agent;

/// <summary>
/// Windows app discovery uses the same Start Menu shortcuts that users launch from Start. This deliberately avoids
/// scraping undocumented package databases or guessing executable paths. Packaged apps appear when Windows has a
/// Start Menu shortcut for them; apps without one are not advertised.
/// </summary>
public sealed partial class AppCatalog
{
    internal sealed record WindowsShortcut(string Path, string Name);

    internal static List<WindowsShortcut> ReadWindowsShortcuts(IEnumerable<string> roots)
    {
        // The user Start Menu is enumerated before the common Start Menu. Deduplicate by display name so the
        // same application installed for one user and for all users appears only once in the picker.
        var found = new Dictionary<string, WindowsShortcut>(StringComparer.OrdinalIgnoreCase);
        foreach (var root in roots.Where(p => !string.IsNullOrWhiteSpace(p)).Distinct(StringComparer.OrdinalIgnoreCase))
        {
            IEnumerable<string> files;
            try
            {
                files = Directory.Exists(root)
                    ? Directory.EnumerateFiles(root, "*.lnk", new EnumerationOptions
                    {
                        RecurseSubdirectories = true,
                        MaxRecursionDepth = 8,
                        IgnoreInaccessible = true,
                        AttributesToSkip = FileAttributes.ReparsePoint | FileAttributes.System,
                    }).ToList()
                    : [];
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { continue; }

            foreach (var file in files.Order(StringComparer.OrdinalIgnoreCase))
            {
                var name = System.IO.Path.GetFileNameWithoutExtension(file).Trim();
                if (name.Length == 0 || name.StartsWith(".", StringComparison.Ordinal)) continue;
                // Start Menu folders contain help links and uninstallers as well as applications.
                if (name.Contains("uninstall", StringComparison.OrdinalIgnoreCase) ||
                    name.Contains("readme", StringComparison.OrdinalIgnoreCase)) continue;
                var full = System.IO.Path.GetFullPath(file);
                found.TryAdd(name, new WindowsShortcut(full, name));
            }
        }
        return found.Values.OrderBy(x => x.Name, StringComparer.OrdinalIgnoreCase).ToList();
    }
}
