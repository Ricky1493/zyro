using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using ExcelDataReader;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Phase3CatalogServices : IPhase3CatalogServices
    {
        private readonly IPhase3CatalogRepositories _repo;

        public Phase3CatalogServices(IPhase3CatalogRepositories repo)
        {
            _repo = repo;
        }

        // ── Hierarchy Levels ─────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveHierarchyLevelAsync(HierarchyLevelDto dto, int userId)
            => await _repo.SaveHierarchyLevelAsync(dto, userId);

        public async Task<IEnumerable<HierarchyLevelDto>> GetHierarchyLevelsAsync(int companyId)
            => await _repo.GetHierarchyLevelsAsync(companyId);

        public async Task<string> DeleteHierarchyLevelAsync(int id, int companyId)
            => await _repo.DeleteHierarchyLevelAsync(id, companyId);

        // ── Hierarchy Nodes ───────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveHierarchyNodeAsync(HierarchyNodeDto dto, int userId)
        {
            if (string.IsNullOrWhiteSpace(dto.Slug) && !string.IsNullOrWhiteSpace(dto.NodeName))
            {
                dto.Slug = dto.NodeName.ToLower().Replace(" ", "-").Replace("/", "-");
            }
            return await _repo.SaveHierarchyNodeAsync(dto, userId);
        }

        public async Task<IEnumerable<HierarchyNodeDto>> GetHierarchyNodesByLevelAsync(int companyId, int levelId, int parentId)
            => await _repo.GetHierarchyNodesByLevelAsync(companyId, levelId, parentId);

        public async Task<IEnumerable<HierarchyNodeDto>> GetAllHierarchyNodesAsync(int companyId)
            => await _repo.GetAllHierarchyNodesAsync(companyId);

        public async Task<string> DeleteHierarchyNodeAsync(int id, int companyId)
            => await _repo.DeleteHierarchyNodeAsync(id, companyId);

        public async Task<string> ImportHierarchyNodesAsync(int companyId, int levelId, Stream excelStream, int userId)
        {
            try
            {
                System.Text.Encoding.RegisterProvider(System.Text.CodePagesEncodingProvider.Instance);
                IExcelDataReader reader;
                try
                {
                    reader = ExcelReaderFactory.CreateReader(excelStream);
                }
                catch
                {
                    excelStream.Position = 0;
                    reader = ExcelReaderFactory.CreateCsvReader(excelStream);
                }
                using var disposableReader = reader;

                var result = reader.AsDataSet(new ExcelDataSetConfiguration
                {
                    ConfigureDataTable = (_) => new ExcelDataTableConfiguration { UseHeaderRow = true }
                });

                if (result.Tables.Count == 0) return "No data found in Excel file.";
                var table = result.Tables[0];
                int imported = 0, failed = 0;

                var allNodes = (await _repo.GetAllHierarchyNodesAsync(companyId)).ToList();
                var allLevels = (await _repo.GetHierarchyLevelsAsync(companyId)).Where(x => x.IsEnabled).OrderBy(x => x.SortOrder).ToList();
                var targetLevelIndex = allLevels.FindIndex(x => x.Id == levelId);
                var ancestorLevels = targetLevelIndex > 0 ? allLevels.Take(targetLevelIndex).ToList() : new List<HierarchyLevelDto>();

                foreach (System.Data.DataRow row in table.Rows)
                {
                    try
                    {
                        var name = row.Table.Columns.Contains("Node Name") ? row["Node Name"]?.ToString()?.Trim() : null;
                        if (string.IsNullOrWhiteSpace(name)) { failed++; continue; }

                        int? parentId = null;
                        bool rowFailed = false;

                        if (ancestorLevels.Count > 0)
                        {
                            int? currentParentId = null;
                            foreach (var al in ancestorLevels)
                            {
                                var colName = al.LevelName;
                                if (row.Table.Columns.Contains(colName))
                                {
                                    var ancName = row[colName]?.ToString()?.Trim();
                                    if (!string.IsNullOrEmpty(ancName))
                                    {
                                        var match = allNodes.FirstOrDefault(n => n.LevelId == al.Id && n.ParentId == currentParentId && string.Equals(n.NodeName, ancName, StringComparison.OrdinalIgnoreCase));
                                        if (match != null)
                                        {
                                            currentParentId = match.Id;
                                        }
                                        else
                                        {
                                            if (al.IsRequired)
                                            {
                                                rowFailed = true;
                                                break;
                                            }
                                        }
                                    }
                                }
                            }
                            if (rowFailed) { failed++; continue; }
                            parentId = currentParentId;
                        }

                        var dto = new HierarchyNodeDto
                        {
                            Id = 0,
                            CompanyId = companyId,
                            LevelId = levelId,
                            ParentId = parentId,
                            NodeName = name,
                            Slug = row.Table.Columns.Contains("Slug") ? row["Slug"]?.ToString() : null,
                            Description = row.Table.Columns.Contains("Description") ? row["Description"]?.ToString() : null,
                            ImageUrl = null, // Bulk upload does not set image URL anymore
                            IsActive = true,
                            SortOrder = row.Table.Columns.Contains("Sort Order") && int.TryParse(row["Sort Order"]?.ToString(), out int so) ? so : 0
                        };

                        var (id, err) = await SaveHierarchyNodeAsync(dto, userId);
                        if (string.IsNullOrEmpty(err))
                        {
                            imported++;
                            // Add to our local list so subsequent rows can reference it!
                            dto.Id = id;
                            allNodes.Add(dto);
                        }
                        else failed++;
                    }
                    catch { failed++; }
                }

                return $"Import complete: {imported} imported, {failed} failed.";
            }
            catch (Exception ex)
            {
                return $"Error processing file: {ex.Message}";
            }
        }

        // ── Products ─────────────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveProductAsync(ProductSaveRequestDto request, int companyId, int userId)
        {
            request.Product.CompanyId = companyId;

            // Auto-generate slug if empty
            if (string.IsNullOrWhiteSpace(request.Product.Slug))
                request.Product.Slug = request.Product.ProductName?.ToLower().Replace(" ", "-").Replace("/", "-");

            var (newId, error) = await _repo.SaveProductAsync(request.Product, userId);
            if (!string.IsNullOrEmpty(error)) return (0, error);

            // Save related data
            await _repo.SaveProductHierarchyMappingsAsync(newId, request.HierarchyNodeIds, companyId);
            await _repo.SaveProductImagesAsync(newId, request.Images);
            await _repo.SaveProductDocumentsAsync(newId, request.Documents);
            await _repo.SaveProductVariantsAsync(newId, request.Variants);

            return (newId, string.Empty);
        }

        public async Task<(IEnumerable<ProductDto> Items, int TotalCount)> GetAllProductsAsync(int companyId, string search, string status, int nodeId, int page, int pageSize)
            => await _repo.GetAllProductsAsync(companyId, search, status, nodeId, page, pageSize);

        public async Task<ProductDetailDto> GetProductByIdAsync(int companyId, int productId)
            => await _repo.GetProductByIdAsync(companyId, productId);

        public async Task<string> UpdateProductStatusAsync(int id, int companyId, string status, int userId)
            => await _repo.UpdateProductStatusAsync(id, companyId, status, userId);

        public async Task<(int Id, string Error)> CloneProductAsync(int companyId, int productId, int userId)
        {
            var existing = await _repo.GetProductByIdAsync(companyId, productId);
            if (existing?.Product == null) return (0, "Product not found.");

            var cloned = existing.Product;
            cloned.Id = 0;
            cloned.Sku = cloned.Sku + "-COPY-" + DateTime.Now.ToString("MMddHHmm");
            cloned.ProductName = cloned.ProductName + " (Copy)";
            cloned.Slug = null; // Let auto-generate

            var request = new ProductSaveRequestDto
            {
                Product = cloned,
                HierarchyNodeIds = existing.HierarchyMappings.Select(m => m.NodeId).ToList(),
                Images = existing.Images,
                Documents = existing.Documents,
                Variants = existing.Variants.Select(v => new ProductVariantDto
                {
                    AttributeName = v.AttributeName,
                    AttributeValue = v.AttributeValue,
                    VariantSku = v.VariantSku + "-COPY",
                    Price = v.Price,
                    StockQuantity = v.StockQuantity,
                    IsActive = v.IsActive,
                    SortOrder = v.SortOrder
                }).ToList()
            };

            return await SaveProductAsync(request, companyId, userId);
        }

        // ── Import / Export ────────────────────────────────────────────────────

        public async Task<ProductBulkImportResultDto> ImportProductsAsync(int companyId, Stream excelStream, int userId, bool upsert = true)
        {
            var result = new ProductBulkImportResultDto();
            try
            {
                System.Text.Encoding.RegisterProvider(System.Text.CodePagesEncodingProvider.Instance);
                IExcelDataReader reader;
                try
                {
                    reader = ExcelReaderFactory.CreateReader(excelStream);
                }
                catch
                {
                    excelStream.Position = 0;
                    reader = ExcelReaderFactory.CreateCsvReader(excelStream);
                }
                using var disposableReader = reader;

                var dataSet = reader.AsDataSet(new ExcelDataSetConfiguration
                {
                    ConfigureDataTable = (_) => new ExcelDataTableConfiguration { UseHeaderRow = true }
                });

                if (dataSet.Tables.Count == 0 || dataSet.Tables[0].Rows.Count == 0)
                {
                    result.Errors.Add("No data rows found in the uploaded file.");
                    return result;
                }

                var table = dataSet.Tables[0];
                result.TotalRows = table.Rows.Count;

                // Load all hierarchy nodes to map category by name
                var allNodes = (await _repo.GetAllHierarchyNodesAsync(companyId)).ToList();

                string GetCol(System.Data.DataRow r, params string[] names)
                {
                    foreach (var n in names)
                    {
                        if (r.Table.Columns.Contains(n))
                        {
                            var val = r[n]?.ToString();
                            if (!string.IsNullOrWhiteSpace(val)) return val.Trim();
                        }
                    }
                    return null;
                }

                int rowIdx = 1;
                foreach (System.Data.DataRow row in table.Rows)
                {
                    rowIdx++;
                    try
                    {
                        var sku = GetCol(row, "SKU", "sku", "Product SKU", "Item Code", "Product Code");
                        var name = GetCol(row, "Product Name", "product_name", "ProductName", "Name", "Title");

                        if (string.IsNullOrWhiteSpace(sku) || string.IsNullOrWhiteSpace(name))
                        {
                            result.FailedCount++;
                            result.Errors.Add($"Row {rowIdx}: Missing required SKU or Product Name.");
                            continue;
                        }

                        // Parse pricing & tax fields
                        decimal? sp = null;
                        var spStr = GetCol(row, "Selling Price", "selling_price", "SellingPrice", "Price", "SP", "Rate");
                        if (decimal.TryParse(spStr, out var parsedSp)) sp = parsedSp;

                        decimal? mrp = null;
                        var mrpStr = GetCol(row, "MRP", "mrp", "Max Retail Price", "List Price");
                        if (decimal.TryParse(mrpStr, out var parsedMrp)) mrp = parsedMrp;

                        var hsn = GetCol(row, "HSN Code", "hsn_code", "HSN", "hsn", "hsn_sac_code", "SAC", "SAC Code");

                        decimal gstRate = 18.00m;
                        var gstStr = GetCol(row, "GST Rate (%)", "GST Rate", "Tax Rate", "tax_rate", "GST %", "gst_rate", "Tax %", "Tax Rate (%)");
                        if (decimal.TryParse(gstStr, out var parsedGst)) gstRate = parsedGst;

                        bool isTaxInclusive = false;
                        var taxTypeStr = GetCol(row, "Tax Type (Exclusive/Inclusive)", "Tax Type", "tax_type", "is_tax_inclusive", "Tax Inclusivity");
                        if (!string.IsNullOrWhiteSpace(taxTypeStr) && (taxTypeStr.Equals("Inclusive", StringComparison.OrdinalIgnoreCase) || taxTypeStr == "1" || taxTypeStr.Equals("true", StringComparison.OrdinalIgnoreCase)))
                        {
                            isTaxInclusive = true;
                        }

                        var status = GetCol(row, "Status", "status") ?? "Active";
                        var desc = GetCol(row, "Description", "description", "Details");
                        var smallDesc = GetCol(row, "Small Description", "small_description", "Short Description");
                        var metaTitle = GetCol(row, "Meta Title", "meta_title");
                        var metaDesc = GetCol(row, "Meta Description", "meta_description");
                        var categoryName = GetCol(row, "Category", "Hierarchy", "category", "Node");

                        // Category mapping if found
                        var hierarchyNodeIds = new List<int>();
                        if (!string.IsNullOrWhiteSpace(categoryName))
                        {
                            var matchedNode = allNodes.FirstOrDefault(n => n.NodeName.Equals(categoryName, StringComparison.OrdinalIgnoreCase));
                            if (matchedNode != null) hierarchyNodeIds.Add(matchedNode.Id);
                        }

                        // Check if product exists for Upsert
                        var existingProduct = await _repo.GetProductBySkuAsync(companyId, sku);
                        int productId = 0;
                        if (existingProduct != null)
                        {
                            if (!upsert)
                            {
                                result.FailedCount++;
                                result.Errors.Add($"Row {rowIdx}: SKU '{sku}' already exists (skipped).");
                                continue;
                            }
                            productId = existingProduct.Id;
                        }

                        var request = new ProductSaveRequestDto
                        {
                            Product = new ProductDto
                            {
                                Id = productId,
                                CompanyId = companyId,
                                Sku = sku,
                                ProductName = name,
                                Description = desc,
                                SmallDescription = smallDesc,
                                SellingPrice = sp,
                                Mrp = mrp,
                                HsnSacCode = hsn,
                                GstRate = gstRate,
                                IsTaxInclusive = isTaxInclusive,
                                Status = status,
                                MetaTitle = metaTitle,
                                MetaDescription = metaDesc,
                            },
                            HierarchyNodeIds = hierarchyNodeIds,
                            Images = new List<ProductImageDto>(),
                            Documents = new List<ProductDocumentDto>(),
                            Variants = new List<ProductVariantDto>()
                        };

                        var (id, err) = await SaveProductAsync(request, companyId, userId);
                        if (string.IsNullOrEmpty(err))
                        {
                            if (productId > 0) result.UpdatedCount++;
                            else result.ImportedCount++;
                        }
                        else
                        {
                            result.FailedCount++;
                            result.Errors.Add($"Row {rowIdx} ({sku}): {err}");
                        }
                    }
                    catch (Exception ex)
                    {
                        result.FailedCount++;
                        result.Errors.Add($"Row {rowIdx}: {ex.Message}");
                    }
                }

                result.Messages.Add($"Processing finished: {result.ImportedCount} created, {result.UpdatedCount} updated, {result.FailedCount} failed.");
                return result;
            }
            catch (Exception ex)
            {
                result.Errors.Add($"Failed to parse Excel/CSV: {ex.Message}");
                return result;
            }
        }

        public async Task<byte[]> GetProductImportTemplateAsync(int companyId)
        {
            var sb = new StringBuilder();
            sb.AppendLine("SKU,Product Name,Selling Price,MRP,HSN Code,GST Rate (%),Tax Type (Exclusive/Inclusive),Status,Category,Description");
            sb.AppendLine("\"GAB-SA-003\",\"Gabriel Heavy-Duty Shock Absorber (Front)\",3500.00,4200.00,\"87088000\",18,\"Exclusive\",\"Active\",\"Shock Absorber\",\"Heavy-duty twin-tube shock absorber for commercial vehicles\"");
            sb.AppendLine("\"BOS-BP-102\",\"Bosch Performance Brake Pads Set\",1850.00,2200.00,\"87083000\",18,\"Exclusive\",\"Active\",\"Brake Assembly\",\"Premium ceramic low-dust front brake pads\"");
            sb.AppendLine("\"LUM-HL-045\",\"Lumax High-Intensity Headlamp Unit\",2400.00,2800.00,\"85122010\",28,\"Exclusive\",\"Active\",\"Lighting\",\"High-luminosity halogen headlamp assembly\"");
            return Encoding.UTF8.GetBytes(sb.ToString());
        }

        public async Task<byte[]> ExportProductsAsync(int companyId, string search, string status)
        {
            var (items, _) = await _repo.GetAllProductsAsync(companyId, search, status, 0, 1, 100000);

            var sb = new StringBuilder();
            sb.AppendLine("SKU,Product Name,Selling Price,MRP,HSN Code,GST Rate (%),Tax Type,Status,Hierarchy Path,Meta Title,Created At");
            foreach (var p in items)
            {
                var taxType = p.IsTaxInclusive ? "Inclusive" : "Exclusive";
                sb.AppendLine($"\"{p.Sku}\",\"{p.ProductName}\",{p.SellingPrice ?? 0},{p.Mrp ?? 0},\"{p.HsnSacCode ?? p.HsnCode ?? ""}\",{p.GstRate},\"{taxType}\",\"{p.Status}\",\"{p.HierarchyPath}\",\"{p.MetaTitle}\",\"{p.CreatedAt:yyyy-MM-dd}\"");
            }
            return Encoding.UTF8.GetBytes(sb.ToString());
        }

        // ── Dashboard ─────────────────────────────────────────────────────────

        public async Task<CatalogDashboardMetricsDto> GetDashboardMetricsAsync(int companyId)
            => await _repo.GetDashboardMetricsAsync(companyId);
    }
}
