#nullable disable

using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Billing;
using Dapper;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class BillingRepository : IBillingRepository
    {
        private readonly string _connStr;
        private static readonly JsonSerializerOptions _jsonCamelCase = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

        public BillingRepository(string connectionString)
        {
            _connStr = connectionString;
        }

        // ── SALES INVOICE & POS ──────────────────────────────────────────────
        private async Task InsertInvoiceLogAsync(
            MySqlConnection connection, int companyId, int invoiceId,
            string actionType, string description, string actorType, int? userId, string actorName = null)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(actorName))
                {
                    if (userId.HasValue && userId.Value > 0)
                    {
                        actorName = await connection.ExecuteScalarAsync<string>(
                            "SELECT full_name FROM users WHERE id = @userId LIMIT 1",
                            new { userId = userId.Value });
                    }
                    if (string.IsNullOrWhiteSpace(actorName))
                        actorName = actorType == "Client" ? "Client" : "System";
                }

                await connection.ExecuteAsync(@"
                    INSERT INTO bill_invoice_logs (company_id, invoice_id, action_type, description, actor_type, actor_name)
                    VALUES (@companyId, @invoiceId, @actionType, @description, @actorType, @actorName)",
                    new { companyId, invoiceId, actionType, description, actorType, actorName });
            }
            catch
            {
                // Logging should never break primary invoice operations
            }
        }

        public async Task<(int Id, string InvoiceNo, string Error)> SaveSalesInvoiceAsync(int companyId, SaveSalesInvoiceDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            bool isDraft = dto.IsDraft || string.Equals(dto.Status, "Draft", StringComparison.OrdinalIgnoreCase);
            string targetStatus = isDraft ? "Draft" : "Posted";

            if (dto.Id > 0)
            {
                try
                {
                    var existing = await connection.QueryFirstOrDefaultAsync<(int Id, string InvoiceNo, string Status, decimal PaidAmount, string PublicToken)>(@"
                        SELECT id AS Id, invoice_no AS InvoiceNo, status AS Status, paid_amount AS PaidAmount, public_token AS PublicToken
                        FROM bill_sales_invoices
                        WHERE id = @id AND company_id = @companyId
                        LIMIT 1", new { id = dto.Id, companyId });

                    if (existing.Id <= 0) return (0, null, "Invoice not found.");
                    if (string.Equals(existing.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                        return (0, null, "Cancelled invoices cannot be edited.");
                    if (existing.PaidAmount > 0)
                        return (0, null, "Invoices with recorded payments cannot be edited.");

                    decimal effectivePaid = isDraft ? 0m : dto.PaidAmount;
                    string paymentMethod = dto.PaymentMethod ?? "Cash";
                    decimal creditUsedNow = 0m;

                    if (!isDraft && (dto.UseCreditLimit || paymentMethod == "Credit Limit") && dto.CustomerId > 0)
                    {
                        decimal settleAmt = effectivePaid > 0 ? effectivePaid : dto.GrandTotal;
                        var custCredit = await connection.QueryFirstOrDefaultAsync<(decimal CreditLimit, decimal CreditUsed)>(
                            "SELECT credit_limit AS CreditLimit, credit_used AS CreditUsed FROM customers WHERE id = @custId AND company_id = @companyId LIMIT 1",
                            new { custId = dto.CustomerId, companyId });

                        if (custCredit.CreditLimit - custCredit.CreditUsed >= settleAmt)
                        {
                            await connection.ExecuteAsync(
                                "UPDATE customers SET credit_used = credit_used + @amt WHERE id = @custId AND company_id = @companyId",
                                new { amt = settleAmt, custId = dto.CustomerId, companyId });
                            creditUsedNow = settleAmt;
                            effectivePaid = settleAmt;
                            paymentMethod = "Credit Limit";
                        }
                    }

                    decimal balanceNow = Math.Max(0, dto.GrandTotal - effectivePaid);
                    string payStatus = effectivePaid <= 0 ? "Pending" : (balanceNow <= 0.01m ? "Paid" : "Partial");
                    string valStatus = (dto.InvoiceType == "Retail POS") ? "Verified" : "Pending Verification";
                    string publicToken = string.IsNullOrWhiteSpace(existing.PublicToken) ? Guid.NewGuid().ToString("N") : existing.PublicToken;

                    await connection.ExecuteAsync(@"
                        UPDATE bill_sales_invoices
                        SET warehouse_id = @warehouseId,
                            customer_id = @customerId,
                            customer_name = @customerName,
                            customer_mobile = @customerMobile,
                            customer_gstin = @customerGstin,
                            invoice_type = @invoiceType,
                            invoice_date = @invoiceDate,
                            due_date = @dueDate,
                            place_of_supply = @placeOfSupply,
                            total_taxable_amount = @totalTaxable,
                            total_cgst = @totalCgst,
                            total_sgst = @totalSgst,
                            total_igst = @totalIgst,
                            total_cess = @totalCess,
                            discount_amount = @discountAmount,
                            round_off = @roundOff,
                            grand_total = @grandTotal,
                            paid_amount = @effectivePaid,
                            balance_amount = @balanceNow,
                            payment_status = @payStatus,
                            payment_method = @paymentMethod,
                            status = @targetStatus,
                            remarks = @remarks,
                            transaction_number = @txnNo,
                            public_token = @publicToken,
                            credit_limit_used = @creditUsedNow,
                            validation_status = @valStatus
                        WHERE id = @id AND company_id = @companyId",
                        new
                        {
                            warehouseId = dto.WarehouseId,
                            customerId = dto.CustomerId > 0 ? dto.CustomerId : (int?)null,
                            customerName = dto.CustomerName ?? "Walk-in Customer",
                            customerMobile = dto.CustomerMobile,
                            customerGstin = dto.CustomerGstin,
                            invoiceType = dto.InvoiceType ?? "Tax Invoice",
                            invoiceDate = dto.InvoiceDate,
                            dueDate = dto.DueDate,
                            placeOfSupply = dto.PlaceOfSupply ?? "Local",
                            totalTaxable = dto.TotalTaxableAmount,
                            totalCgst = dto.TotalCgst,
                            totalSgst = dto.TotalSgst,
                            totalIgst = dto.TotalIgst,
                            totalCess = dto.TotalCess,
                            discountAmount = dto.DiscountAmount,
                            roundOff = dto.RoundOff,
                            grandTotal = dto.GrandTotal,
                            effectivePaid,
                            balanceNow,
                            payStatus,
                            paymentMethod,
                            targetStatus,
                            remarks = dto.Remarks,
                            txnNo = dto.TransactionNumber,
                            publicToken,
                            creditUsedNow,
                            valStatus,
                            id = dto.Id,
                            companyId
                        });

                    await connection.ExecuteAsync("DELETE FROM bill_sales_invoice_items WHERE invoice_id = @id", new { id = dto.Id });

                    if (dto.Items != null && dto.Items.Count > 0)
                    {
                        foreach (var item in dto.Items)
                        {
                            await connection.ExecuteAsync(@"
                                INSERT INTO bill_sales_invoice_items (
                                    invoice_id, product_id, item_name, sku, barcode, hsn_code,
                                    quantity, unit, unit_price, discount_percent, discount_amount,
                                    taxable_value, gst_rate, cgst_rate, cgst_amount, sgst_rate, sgst_amount,
                                    igst_rate, igst_amount, cess_amount, total_amount
                                ) VALUES (
                                    @invoiceId, @productId, @itemName, @sku, @barcode, @hsnCode,
                                    @quantity, @unit, @unitPrice, @discountPercent, @discountAmount,
                                    @taxableValue, @gstRate, @cgstRate, @cgstAmount, @sgstRate, @sgstAmount,
                                    @igstRate, @igstAmount, @cessAmount, @totalAmount
                                )",
                                new
                                {
                                    invoiceId = dto.Id,
                                    productId = item.ProductId ?? 0,
                                    itemName = item.ItemName ?? "Item",
                                    sku = item.Sku,
                                    barcode = item.Barcode,
                                    hsnCode = item.HsnCode,
                                    quantity = item.Quantity,
                                    unit = item.Unit ?? "PCS",
                                    unitPrice = item.UnitPrice,
                                    discountPercent = item.DiscountPercent,
                                    discountAmount = item.DiscountAmount,
                                    taxableValue = item.TaxableValue,
                                    gstRate = item.GstRate,
                                    cgstRate = item.CgstRate,
                                    cgstAmount = item.CgstAmount,
                                    sgstRate = item.SgstRate,
                                    sgstAmount = item.SgstAmount,
                                    igstRate = item.IgstRate,
                                    igstAmount = item.IgstAmount,
                                    cessAmount = item.CessAmount,
                                    totalAmount = item.TotalAmount
                                });
                        }
                    }

                    if (!isDraft && effectivePaid > 0)
                    {
                        await connection.ExecuteAsync(@"
                            INSERT INTO bill_invoice_payments
                            (company_id, invoice_id, amount, payment_mode, transaction_number, used_credit_limit, submitted_by_type, submitted_by_id, validation_status, remarks)
                            VALUES (@companyId, @id, @effectivePaid, @paymentMethod, @txnNo, @usedCredit, 'CRM', @userId, @valStatus, @remarks)",
                            new
                            {
                                companyId,
                                id = dto.Id,
                                effectivePaid,
                                paymentMethod,
                                txnNo = dto.TransactionNumber,
                                usedCredit = creditUsedNow > 0 ? 1 : 0,
                                userId,
                                valStatus,
                                remarks = dto.Remarks ?? "Initial invoice settlement"
                            });
                    }

                    await InsertInvoiceLogAsync(connection, companyId, dto.Id,
                        isDraft ? "Draft Updated" : "Issued",
                        $"Invoice {existing.InvoiceNo} {(isDraft ? "draft updated" : "updated and issued")} (₹{dto.GrandTotal:N2}).",
                        "User", userId);

                    return (dto.Id, existing.InvoiceNo, null);
                }
                catch (Exception ex)
                {
                    return (0, null, ex.Message);
                }
            }

            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", dto.WarehouseId);
            p.Add("p_customer_id", dto.CustomerId > 0 ? dto.CustomerId : (int?)null);
            p.Add("p_customer_name", dto.CustomerName ?? "Walk-in Customer");
            p.Add("p_customer_mobile", dto.CustomerMobile);
            p.Add("p_customer_gstin", dto.CustomerGstin);
            p.Add("p_invoice_type", dto.InvoiceType ?? "Tax Invoice");
            p.Add("p_invoice_date", dto.InvoiceDate);
            p.Add("p_due_date", dto.DueDate);
            p.Add("p_place_of_supply", dto.PlaceOfSupply ?? "Local");
            p.Add("p_total_taxable_amount", dto.TotalTaxableAmount);
            p.Add("p_total_cgst", dto.TotalCgst);
            p.Add("p_total_sgst", dto.TotalSgst);
            p.Add("p_total_igst", dto.TotalIgst);
            p.Add("p_total_cess", dto.TotalCess);
            p.Add("p_discount_amount", dto.DiscountAmount);
            p.Add("p_round_off", dto.RoundOff);
            p.Add("p_grand_total", dto.GrandTotal);
            p.Add("p_paid_amount", isDraft ? 0m : dto.PaidAmount);
            p.Add("p_payment_method", dto.PaymentMethod ?? "Cash");
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_user_id", userId);
            p.Add("p_pos_shift_id", dto.PosShiftId);

            var itemsJson = JsonSerializer.Serialize(dto.Items ?? new List<SalesInvoiceItemDto>(), _jsonCamelCase);
            p.Add("p_items_json", itemsJson);

            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_invoice_no", dbType: DbType.String, size: 100, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_SalesInvoice_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, null, err);

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var invNo = p.Get<string>("p_invoice_no");

                if (newId > 0)
                {
                    int resolvedAssignedTo = dto.AssignedTo ?? 0;
                    if (resolvedAssignedTo <= 0 && dto.DealId.HasValue && dto.DealId.Value > 0)
                    {
                        resolvedAssignedTo = await connection.ExecuteScalarAsync<int?>(
                            "SELECT deal_owner_id FROM crm_deals WHERE id = @dealId AND company_id = @companyId LIMIT 1",
                            new { dealId = dto.DealId.Value, companyId }) ?? 0;
                    }
                    if (resolvedAssignedTo <= 0 && dto.LeadId.HasValue && dto.LeadId.Value > 0)
                    {
                        resolvedAssignedTo = await connection.ExecuteScalarAsync<int?>(
                            "SELECT assigned_employee_id FROM crm_leads WHERE id = @leadId AND company_id = @companyId LIMIT 1",
                            new { leadId = dto.LeadId.Value, companyId }) ?? 0;
                    }
                    if (resolvedAssignedTo <= 0) resolvedAssignedTo = userId;

                    string publicToken = Guid.NewGuid().ToString("N");
                    decimal creditUsedNow = 0;
                    decimal effectivePaid = isDraft ? 0m : dto.PaidAmount;
                    string paymentMethod = dto.PaymentMethod ?? "Cash";

                    if (!isDraft && (dto.UseCreditLimit || paymentMethod == "Credit Limit") && dto.CustomerId > 0)
                    {
                        decimal settleAmt = effectivePaid > 0 ? effectivePaid : dto.GrandTotal;
                        var custCredit = await connection.QueryFirstOrDefaultAsync<(decimal CreditLimit, decimal CreditUsed)>(
                            "SELECT credit_limit AS CreditLimit, credit_used AS CreditUsed FROM customers WHERE id = @custId AND company_id = @companyId LIMIT 1",
                            new { custId = dto.CustomerId, companyId });

                        if (custCredit.CreditLimit - custCredit.CreditUsed >= settleAmt)
                        {
                            await connection.ExecuteAsync(
                                "UPDATE customers SET credit_used = credit_used + @amt WHERE id = @custId AND company_id = @companyId",
                                new { amt = settleAmt, custId = dto.CustomerId, companyId });
                            creditUsedNow = settleAmt;
                            effectivePaid = settleAmt;
                            paymentMethod = "Credit Limit";
                        }
                    }

                    decimal balanceNow = Math.Max(0, dto.GrandTotal - effectivePaid);
                    string payStatus = effectivePaid <= 0 ? "Pending" : (balanceNow <= 0.01m ? "Paid" : "Partial");
                    string valStatus = (dto.InvoiceType == "Retail POS") ? "Verified" : "Pending Verification";

                    await connection.ExecuteAsync(@"
                        UPDATE bill_sales_invoices
                        SET deal_id = @dealId,
                            quote_id = @quoteId,
                            lead_id = COALESCE(@leadId, lead_id),
                            assigned_to = @assignedTo,
                            transaction_number = @txnNo,
                            public_token = @publicToken,
                            credit_limit_used = @creditUsedNow,
                            paid_amount = @effectivePaid,
                            balance_amount = @balanceNow,
                            payment_status = @payStatus,
                            payment_method = @paymentMethod,
                            status = @targetStatus,
                            validation_status = @valStatus
                        WHERE id = @newId AND company_id = @companyId",
                        new
                        {
                            dealId = dto.DealId,
                            quoteId = dto.QuoteId,
                            leadId = dto.LeadId,
                            assignedTo = resolvedAssignedTo,
                            txnNo = dto.TransactionNumber,
                            publicToken,
                            creditUsedNow,
                            effectivePaid,
                            balanceNow,
                            payStatus,
                            paymentMethod,
                            targetStatus,
                            valStatus,
                            newId,
                            companyId
                        });

                    if (!isDraft && effectivePaid > 0)
                    {
                        await connection.ExecuteAsync(@"
                            INSERT INTO bill_invoice_payments
                            (company_id, invoice_id, amount, payment_mode, transaction_number, used_credit_limit, submitted_by_type, submitted_by_id, validation_status, remarks)
                            VALUES (@companyId, @newId, @effectivePaid, @paymentMethod, @txnNo, @usedCredit, 'CRM', @userId, @valStatus, @remarks)",
                            new
                            {
                                companyId,
                                newId,
                                effectivePaid,
                                paymentMethod,
                                txnNo = dto.TransactionNumber,
                                usedCredit = creditUsedNow > 0 ? 1 : 0,
                                userId,
                                valStatus,
                                remarks = dto.Remarks ?? "Initial invoice settlement"
                            });
                    }

                    await InsertInvoiceLogAsync(connection, companyId, newId,
                        isDraft ? "Draft Saved" : "Created",
                        $"Invoice {invNo} {(isDraft ? "saved as Draft" : "created & issued")} for {dto.CustomerName ?? "Walk-in Customer"} (₹{dto.GrandTotal:N2}).",
                        "User", userId);
                }

                return (newId, invNo, null);
            }
            catch (Exception ex)
            {
                return (0, null, ex.Message);
            }
        }

        public async Task<(IEnumerable<SalesInvoiceDto> Items, int TotalCount)> GetAllSalesInvoicesAsync(int companyId, string search, string invoiceType, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_invoice_type", invoiceType);
            p.Add("p_payment_status", paymentStatus);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_SalesInvoice_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = (await multi.ReadAsync<SalesInvoiceDto>()).ToList();

            if (items.Count > 0)
            {
                var ids = items.Select(x => x.Id).ToList();
                var meta = (await connection.QueryAsync<SalesInvoiceDto>(@"
                    SELECT i.id AS Id, i.public_token AS PublicToken, i.status AS Status,
                           i.paid_amount AS PaidAmount, i.balance_amount AS BalanceAmount,
                           i.deal_id AS DealId, i.validation_status AS ValidationStatus,
                           i.customer_mobile AS CustomerMobile, c.email AS CustomerEmail
                    FROM bill_sales_invoices i
                    LEFT JOIN customers c ON i.customer_id = c.id
                    WHERE i.id IN @ids", new { ids })).ToDictionary(x => x.Id);

                foreach (var item in items)
                {
                    if (meta.TryGetValue(item.Id, out var m))
                    {
                        item.PublicToken = m.PublicToken;
                        item.Status = m.Status ?? "Posted";
                        item.PaidAmount = m.PaidAmount;
                        item.BalanceAmount = m.BalanceAmount;
                        item.DealId = m.DealId;
                        item.ValidationStatus = m.ValidationStatus;
                        item.CustomerMobile = m.CustomerMobile ?? item.CustomerMobile;
                        item.CustomerEmail = m.CustomerEmail;
                    }
                }
            }

            return (items, totalCount);
        }

        public async Task<SalesInvoiceDto> GetSalesInvoiceByIdAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_id", id);
            p.Add("p_invoice_id", id);

            SalesInvoiceDto invoice = null;
            using (var multi = await connection.QueryMultipleAsync("sp_Bill_SalesInvoice_GetById", p, commandType: CommandType.StoredProcedure))
            {
                invoice = await multi.ReadFirstOrDefaultAsync<SalesInvoiceDto>();
                if (invoice != null)
                {
                    var items = await multi.ReadAsync<SalesInvoiceItemDto>();
                    invoice.Items = items.ToList();
                }
            }

            if (invoice != null)
            {
                invoice.Payments = (await connection.QueryAsync<InvoicePaymentDto>(@"
                    SELECT id AS Id, invoice_id AS InvoiceId, amount AS Amount, payment_mode AS PaymentMode,
                           transaction_number AS TransactionNumber, used_credit_limit AS UsedCreditLimit,
                           submitted_by_type AS SubmittedByType, submitted_by_id AS SubmittedById,
                           validation_status AS ValidationStatus, validated_by AS ValidatedBy,
                           validated_at AS ValidatedAt, remarks AS Remarks, created_at AS CreatedAt
                    FROM bill_invoice_payments
                    WHERE invoice_id = @id AND company_id = @companyId
                    ORDER BY created_at DESC", new { id, companyId })).ToList();

                invoice.Logs = (await GetInvoiceLogsAsync(companyId, id)).ToList();
            }
            return invoice;
        }

        public async Task<(IEnumerable<SalesInvoiceDto> Items, int TotalCount)> GetCrmDealInvoicesAsync(
            int companyId, int? dealId, int? assignedToUserId, string search, string paymentStatus, string validationStatus, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            int offset = (Math.Max(1, page) - 1) * pageSize;

            var where = @"
                WHERE i.company_id = @companyId
                  AND (@dealId IS NULL OR (
                        i.deal_id = @dealId
                        OR i.quote_id IN (SELECT q.id FROM crm_quotations q WHERE q.deal_id = @dealId)
                        OR (i.deal_id IS NULL AND EXISTS (
                            SELECT 1 FROM crm_deals dt
                            LEFT JOIN customers ct ON dt.customer_id = ct.id
                            WHERE dt.id = @dealId
                              AND (
                                LOWER(TRIM(i.customer_name)) = LOWER(TRIM(COALESCE(NULLIF(ct.company_name, ''), SUBSTRING_INDEX(dt.deal_name, ' - ', 1))))
                                OR LOWER(TRIM(i.customer_name)) = LOWER(TRIM(SUBSTRING_INDEX(dt.deal_name, ' - ', 1)))
                              )
                        ))
                  ))
                  AND (@dealId IS NOT NULL OR i.deal_id IS NOT NULL OR i.quote_id IS NOT NULL OR i.lead_id IS NOT NULL)
                  AND (@assignedTo IS NULL OR i.assigned_to = @assignedTo OR i.created_by = @assignedTo OR d.deal_owner_id = @assignedTo)
                  AND (@search IS NULL OR @search = '' OR i.invoice_no LIKE CONCAT('%', @search, '%') OR i.customer_name LIKE CONCAT('%', @search, '%') OR d.deal_name LIKE CONCAT('%', @search, '%'))
                  AND (@paymentStatus IS NULL OR @paymentStatus = '' OR i.payment_status = @paymentStatus)
                  AND (@validationStatus IS NULL OR @validationStatus = '' OR i.validation_status = @validationStatus)";

            var countSql = $@"
                SELECT COUNT(1)
                FROM bill_sales_invoices i
                LEFT JOIN crm_deals d ON i.deal_id = d.id
                {where}";

            var listSql = $@"
                SELECT i.id AS Id, i.company_id AS CompanyId, i.warehouse_id AS WarehouseId,
                       i.invoice_no AS InvoiceNo, i.customer_id AS CustomerId,
                       i.customer_name AS CustomerName, i.customer_mobile AS CustomerMobile,
                       i.customer_gstin AS CustomerGstin, i.invoice_type AS InvoiceType,
                       i.invoice_date AS InvoiceDate, i.due_date AS DueDate,
                       i.place_of_supply AS PlaceOfSupply,
                       i.total_taxable_amount AS TotalTaxableAmount,
                       i.total_cgst AS TotalCgst, i.total_sgst AS TotalSgst, i.total_igst AS TotalIgst,
                       i.discount_amount AS DiscountAmount, i.grand_total AS GrandTotal,
                       i.paid_amount AS PaidAmount, i.balance_amount AS BalanceAmount,
                       i.payment_status AS PaymentStatus, i.payment_method AS PaymentMethod,
                       i.status AS Status, i.remarks AS Remarks, i.created_at AS CreatedAt,
                       i.deal_id AS DealId, d.deal_name AS DealName, d.deal_code AS DealCode,
                       i.quote_id AS QuoteId, i.lead_id AS LeadId,
                       i.assigned_to AS AssignedTo,
                       CONCAT(au.first_name, ' ', au.last_name) AS AssignedToName,
                       i.transaction_number AS TransactionNumber, i.public_token AS PublicToken,
                       i.credit_limit_used AS CreditLimitUsed,
                       COALESCE(c.credit_limit, 100000) AS CustomerCreditLimit,
                       COALESCE(c.credit_used, 0) AS CustomerCreditUsed,
                       i.validation_status AS ValidationStatus,
                       i.validated_by AS ValidatedBy,
                       CONCAT(vu.first_name, ' ', vu.last_name) AS ValidatedByName,
                       i.validated_at AS ValidatedAt,
                       i.validation_remarks AS ValidationRemarks
                FROM bill_sales_invoices i
                LEFT JOIN crm_deals d ON i.deal_id = d.id
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN company_users au ON i.assigned_to = au.id
                LEFT JOIN company_users vu ON i.validated_by = vu.id
                {where}
                ORDER BY i.created_at DESC
                LIMIT @pageSize OFFSET @offset";

            var param = new
            {
                companyId,
                dealId = (dealId.HasValue && dealId.Value > 0) ? dealId : null,
                assignedTo = (assignedToUserId.HasValue && assignedToUserId.Value > 0) ? assignedToUserId : null,
                search,
                paymentStatus,
                validationStatus,
                pageSize,
                offset
            };

            var totalCount = await connection.ExecuteScalarAsync<int>(countSql, param);
            var items = (await connection.QueryAsync<SalesInvoiceDto>(listSql, param)).ToList();
            return (items, totalCount);
        }

        public async Task<(bool Success, string Error)> SettleInvoicePaymentAsync(int companyId, int invoiceId, SettleInvoicePaymentDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            return await SettlePaymentInternalAsync(connection, companyId, invoiceId, dto, userId);
        }

        public async Task<(bool Success, string Error)> ValidateInvoiceAsync(int companyId, int invoiceId, ValidateInvoiceDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var status = string.IsNullOrWhiteSpace(dto.ValidationStatus) ? "Verified" : dto.ValidationStatus;
            var rows = await connection.ExecuteAsync(@"
                UPDATE bill_sales_invoices
                SET validation_status = @status,
                    validated_by = @userId,
                    validated_at = NOW(),
                    validation_remarks = @remarks
                WHERE id = @invoiceId AND company_id = @companyId",
                new { status, userId, remarks = dto.Remarks, invoiceId, companyId });

            if (rows == 0) return (false, "Invoice not found");

            await connection.ExecuteAsync(@"
                UPDATE bill_invoice_payments
                SET validation_status = @status,
                    validated_by = @userId,
                    validated_at = NOW()
                WHERE invoice_id = @invoiceId AND company_id = @companyId AND validation_status = 'Pending Verification'",
                new { status, userId, invoiceId, companyId });

            await InsertInvoiceLogAsync(connection, companyId, invoiceId,
                "Payment Validated",
                $"Validation status updated to '{status}'{(string.IsNullOrWhiteSpace(dto.Remarks) ? "" : $" — {dto.Remarks}")}.",
                "User", userId);

            return (true, null);
        }

        public async Task<(bool Success, string Error)> SendInvoiceAsync(int companyId, int invoiceId, SendInvoiceDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var inv = await connection.QueryFirstOrDefaultAsync<(int Id, string InvoiceNo, string Status, string PublicToken)>(@"
                SELECT id AS Id, invoice_no AS InvoiceNo, status AS Status, public_token AS PublicToken
                FROM bill_sales_invoices
                WHERE id = @invoiceId AND company_id = @companyId
                LIMIT 1", new { invoiceId, companyId });

            if (inv.Id <= 0) return (false, "Invoice not found.");
            if (string.Equals(inv.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                return (false, "Cancelled invoices cannot be sent.");

            string token = string.IsNullOrWhiteSpace(inv.PublicToken) ? Guid.NewGuid().ToString("N") : inv.PublicToken;
            await connection.ExecuteAsync(@"
                UPDATE bill_sales_invoices
                SET status = CASE WHEN status IN ('Draft', 'Posted') THEN 'Sent' ELSE status END,
                    public_token = @token
                WHERE id = @invoiceId AND company_id = @companyId",
                new { token, invoiceId, companyId });

            string channel = string.IsNullOrWhiteSpace(dto?.Channel) ? "Link" : dto.Channel;
            string recipientInfo = string.IsNullOrWhiteSpace(dto?.Recipient) ? "" : $" ({dto.Recipient})";
            await InsertInvoiceLogAsync(connection, companyId, invoiceId,
                "Sent",
                $"Invoice {inv.InvoiceNo} sent to client via {channel}{recipientInfo}.",
                "User", userId);

            return (true, null);
        }

        public async Task<(bool Success, string Error)> CancelInvoiceAsync(int companyId, int invoiceId, string reason, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var inv = await connection.QueryFirstOrDefaultAsync<(int Id, string InvoiceNo, string Status, decimal PaidAmount)>(@"
                SELECT id AS Id, invoice_no AS InvoiceNo, status AS Status, paid_amount AS PaidAmount
                FROM bill_sales_invoices
                WHERE id = @invoiceId AND company_id = @companyId
                LIMIT 1", new { invoiceId, companyId });

            if (inv.Id <= 0) return (false, "Invoice not found.");
            if (string.Equals(inv.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                return (false, "Invoice is already cancelled.");
            if (inv.PaidAmount > 0)
                return (false, "Cannot cancel an invoice that has already received payments.");

            await connection.ExecuteAsync(@"
                UPDATE bill_sales_invoices
                SET status = 'Cancelled',
                    payment_status = 'Cancelled'
                WHERE id = @invoiceId AND company_id = @companyId",
                new { invoiceId, companyId });

            await InsertInvoiceLogAsync(connection, companyId, invoiceId,
                "Cancelled",
                $"Invoice {inv.InvoiceNo} cancelled{(string.IsNullOrWhiteSpace(reason) ? "" : $": {reason}")}.",
                "User", userId);

            return (true, null);
        }

        public async Task<(bool Success, string Error)> DeleteSalesInvoiceAsync(int companyId, int invoiceId, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            await connection.OpenAsync();
            using var tran = connection.BeginTransaction();
            try
            {
                var exists = await connection.ExecuteScalarAsync<int>(
                    "SELECT COUNT(1) FROM bill_sales_invoices WHERE id = @invoiceId AND company_id = @companyId",
                    new { invoiceId, companyId }, tran);
                if (exists == 0)
                    return (false, "Invoice not found.");

                var adjs = (await connection.QueryAsync<(int AdvancePaymentId, decimal AdjustedAmount)>(
                    "SELECT advance_payment_id AS AdvancePaymentId, adjusted_amount AS AdjustedAmount FROM crm_advance_adjustments WHERE invoice_id = @invoiceId AND company_id = @companyId",
                    new { invoiceId, companyId }, tran)).ToList();

                foreach (var adj in adjs)
                {
                    await connection.ExecuteAsync(
                        "UPDATE crm_advance_payments SET adjusted_amount = GREATEST(0, adjusted_amount - @AdjustedAmount) WHERE id = @AdvancePaymentId AND company_id = @companyId",
                        new { adj.AdjustedAmount, adj.AdvancePaymentId, companyId }, tran);
                }

                await connection.ExecuteAsync(
                    "DELETE FROM crm_advance_adjustments WHERE invoice_id = @invoiceId AND company_id = @companyId",
                    new { invoiceId, companyId }, tran);

                await connection.ExecuteAsync(
                    "DELETE FROM bill_invoice_payments WHERE invoice_id = @invoiceId AND company_id = @companyId",
                    new { invoiceId, companyId }, tran);

                await connection.ExecuteAsync(
                    "DELETE FROM bill_sales_invoice_items WHERE invoice_id = @invoiceId",
                    new { invoiceId }, tran);

                try
                {
                    await connection.ExecuteAsync(
                        "DELETE FROM bill_invoice_logs WHERE invoice_id = @invoiceId AND company_id = @companyId",
                        new { invoiceId, companyId }, tran);
                }
                catch { }

                await connection.ExecuteAsync(
                    "DELETE FROM bill_sales_invoices WHERE id = @invoiceId AND company_id = @companyId",
                    new { invoiceId, companyId }, tran);

                tran.Commit();
                return (true, null);
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<IEnumerable<InvoiceLogDto>> GetInvoiceLogsAsync(int companyId, int invoiceId)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<InvoiceLogDto>(@"
                SELECT id AS Id, invoice_id AS InvoiceId, action_type AS ActionType,
                       description AS Description, actor_type AS ActorType,
                       actor_name AS ActorName, created_at AS CreatedAt
                FROM bill_invoice_logs
                WHERE invoice_id = @invoiceId AND company_id = @companyId
                ORDER BY created_at DESC, id DESC",
                new { invoiceId, companyId });
        }

        public async Task<SalesInvoiceDto> GetPublicInvoiceByTokenAsync(string publicToken)
        {
            using var connection = new MySqlConnection(_connStr);
            var invoice = await connection.QueryFirstOrDefaultAsync<SalesInvoiceDto>(@"
                SELECT i.id AS Id, i.company_id AS CompanyId, i.invoice_no AS InvoiceNo,
                       i.customer_id AS CustomerId, i.customer_name AS CustomerName,
                       i.customer_mobile AS CustomerMobile, i.customer_gstin AS CustomerGstin,
                       i.invoice_type AS InvoiceType, i.invoice_date AS InvoiceDate, i.due_date AS DueDate,
                       i.place_of_supply AS PlaceOfSupply,
                       i.total_taxable_amount AS TotalTaxableAmount,
                       i.total_cgst AS TotalCgst, i.total_sgst AS TotalSgst, i.total_igst AS TotalIgst,
                       i.discount_amount AS DiscountAmount, i.grand_total AS GrandTotal,
                       i.paid_amount AS PaidAmount, i.balance_amount AS BalanceAmount,
                       i.payment_status AS PaymentStatus, i.payment_method AS PaymentMethod,
                       i.status AS Status, i.remarks AS Remarks, i.created_at AS CreatedAt,
                       i.deal_id AS DealId, d.deal_name AS DealName, d.deal_code AS DealCode,
                       i.transaction_number AS TransactionNumber, i.public_token AS PublicToken,
                       i.credit_limit_used AS CreditLimitUsed,
                       COALESCE(c.credit_limit, 100000) AS CustomerCreditLimit,
                       COALESCE(c.credit_used, 0) AS CustomerCreditUsed,
                       i.validation_status AS ValidationStatus,
                       i.validation_remarks AS ValidationRemarks
                FROM bill_sales_invoices i
                LEFT JOIN crm_deals d ON i.deal_id = d.id
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE i.public_token = @publicToken
                LIMIT 1", new { publicToken });

            if (invoice != null)
            {
                invoice.Items = (await connection.QueryAsync<SalesInvoiceItemDto>(@"
                    SELECT product_id AS ProductId, item_name AS ItemName, sku AS Sku, hsn_code AS HsnCode,
                           quantity AS Quantity, unit AS Unit, unit_price AS UnitPrice,
                           discount_percent AS DiscountPercent, taxable_value AS TaxableValue,
                           gst_rate AS GstRate, total_amount AS TotalAmount
                    FROM bill_sales_invoice_items
                    WHERE invoice_id = @id", new { id = invoice.Id })).ToList();

                invoice.Payments = (await connection.QueryAsync<InvoicePaymentDto>(@"
                    SELECT id AS Id, invoice_id AS InvoiceId, amount AS Amount, payment_mode AS PaymentMode,
                           transaction_number AS TransactionNumber, used_credit_limit AS UsedCreditLimit,
                           submitted_by_type AS SubmittedByType, validation_status AS ValidationStatus,
                           remarks AS Remarks, created_at AS CreatedAt
                    FROM bill_invoice_payments
                    WHERE invoice_id = @id
                    ORDER BY created_at DESC", new { id = invoice.Id })).ToList();
            }

            return invoice;
        }

        public async Task<(bool Success, string Error)> SubmitPublicInvoicePaymentAsync(string publicToken, SettleInvoicePaymentDto dto)
        {
            using var connection = new MySqlConnection(_connStr);
            var inv = await connection.QueryFirstOrDefaultAsync<(int Id, int CompanyId)>(
                "SELECT id AS Id, company_id AS CompanyId FROM bill_sales_invoices WHERE public_token = @publicToken LIMIT 1",
                new { publicToken });

            if (inv.Id <= 0) return (false, "Invoice link is invalid or expired.");
            dto.SubmittedByType = "Client";
            return await SettlePaymentInternalAsync(connection, inv.CompanyId, inv.Id, dto, null);
        }

        private async Task<(bool Success, string Error)> SettlePaymentInternalAsync(
            MySqlConnection connection, int companyId, int invoiceId, SettleInvoicePaymentDto dto, int? userId)
        {
            if (dto.Amount <= 0) return (false, "Payment amount must be greater than zero.");

            var inv = await connection.QueryFirstOrDefaultAsync<(int? CustomerId, decimal GrandTotal, decimal PaidAmount, decimal BalanceAmount, string Status)>(@"
                SELECT customer_id AS CustomerId, grand_total AS GrandTotal, paid_amount AS PaidAmount, balance_amount AS BalanceAmount, status AS Status
                FROM bill_sales_invoices
                WHERE id = @invoiceId AND company_id = @companyId
                LIMIT 1", new { invoiceId, companyId });

            if (inv.GrandTotal <= 0) return (false, "Invoice not found.");
            if (string.Equals(inv.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                return (false, "Cannot record payment on a cancelled invoice.");
            if (dto.Amount > inv.BalanceAmount + 0.01m)
                return (false, $"Payment amount ₹{dto.Amount:N2} exceeds remaining balance ₹{inv.BalanceAmount:N2}.");

            bool useCredit = dto.UseCreditLimit || dto.PaymentMode == "Credit Limit";
            if (useCredit)
            {
                if (!dto.ClientApprovedCredit)
                    return (false, "Client approval is required to deduct payment from credit limit.");
                if (!inv.CustomerId.HasValue || inv.CustomerId.Value <= 0)
                    return (false, "Registered customer account is required to use credit limit.");

                var credit = await connection.QueryFirstOrDefaultAsync<(decimal CreditLimit, decimal CreditUsed)>(
                    "SELECT credit_limit AS CreditLimit, credit_used AS CreditUsed FROM customers WHERE id = @cid AND company_id = @companyId LIMIT 1",
                    new { cid = inv.CustomerId.Value, companyId });

                decimal available = credit.CreditLimit - credit.CreditUsed;
                if (available < dto.Amount)
                    return (false, $"Insufficient credit limit. Available: ₹{available:N2}, Requested: ₹{dto.Amount:N2}.");

                await connection.ExecuteAsync(
                    "UPDATE customers SET credit_used = credit_used + @amt WHERE id = @cid AND company_id = @companyId",
                    new { amt = dto.Amount, cid = inv.CustomerId.Value, companyId });
            }

            decimal newPaid = inv.PaidAmount + dto.Amount;
            decimal newBalance = Math.Max(0, inv.GrandTotal - newPaid);
            string newStatus = newBalance <= 0.01m ? "Paid" : "Partial";
            string payMode = useCredit ? "Credit Limit" : (dto.PaymentMode ?? "UPI");

            await connection.ExecuteAsync(@"
                UPDATE bill_sales_invoices
                SET paid_amount = @newPaid,
                    balance_amount = @newBalance,
                    payment_status = @newStatus,
                    payment_method = @payMode,
                    transaction_number = COALESCE(NULLIF(@txnNo, ''), transaction_number),
                    credit_limit_used = credit_limit_used + @creditAdd,
                    validation_status = 'Pending Verification'
                WHERE id = @invoiceId AND company_id = @companyId",
                new
                {
                    newPaid,
                    newBalance,
                    newStatus,
                    payMode,
                    txnNo = dto.TransactionNumber,
                    creditAdd = useCredit ? dto.Amount : 0m,
                    invoiceId,
                    companyId
                });

            await connection.ExecuteAsync(@"
                INSERT INTO bill_invoice_payments
                (company_id, invoice_id, amount, payment_mode, transaction_number, used_credit_limit, submitted_by_type, submitted_by_id, validation_status, remarks)
                VALUES (@companyId, @invoiceId, @amount, @payMode, @txnNo, @usedCredit, @subType, @userId, 'Pending Verification', @remarks)",
                new
                {
                    companyId,
                    invoiceId,
                    amount = dto.Amount,
                    payMode,
                    txnNo = dto.TransactionNumber,
                    usedCredit = useCredit ? 1 : 0,
                    subType = dto.SubmittedByType ?? "CRM",
                    userId,
                    remarks = dto.Remarks
                });

            await InsertInvoiceLogAsync(connection, companyId, invoiceId,
                "Payment Recorded",
                $"Payment of ₹{dto.Amount:N2} via {payMode}{(string.IsNullOrWhiteSpace(dto.TransactionNumber) ? "" : $" (Txn: {dto.TransactionNumber})")} submitted by {dto.SubmittedByType ?? "CRM"}.",
                dto.SubmittedByType ?? "CRM", userId);

            return (true, null);
        }

        // ── PURCHASE BILLS ───────────────────────────────────────────────────
        public async Task<(int Id, string BillNo, string Error)> SavePurchaseBillAsync(int companyId, SavePurchaseBillDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", dto.WarehouseId);
            p.Add("p_supplier_id", dto.SupplierId > 0 ? dto.SupplierId : (int?)null);
            p.Add("p_supplier_name", dto.SupplierName);
            p.Add("p_supplier_bill_no", dto.SupplierBillNo);
            p.Add("p_bill_date", dto.BillDate);
            p.Add("p_due_date", dto.DueDate);
            p.Add("p_total_taxable_amount", dto.TotalTaxableAmount);
            p.Add("p_total_cgst", dto.TotalCgst);
            p.Add("p_total_sgst", dto.TotalSgst);
            p.Add("p_total_igst", dto.TotalIgst);
            p.Add("p_round_off", dto.RoundOff);
            p.Add("p_grand_total", dto.GrandTotal);
            p.Add("p_paid_amount", dto.PaidAmount);
            p.Add("p_payment_method", dto.PaymentMethod ?? "Cash");
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_user_id", userId);

            var itemsJson = JsonSerializer.Serialize(dto.Items ?? new List<PurchaseBillItemDto>(), _jsonCamelCase);
            p.Add("p_items_json", itemsJson);

            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_bill_no", dbType: DbType.String, size: 100, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_PurchaseBill_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, null, err);

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var billNo = p.Get<string>("p_bill_no");
                return (newId, billNo, null);
            }
            catch (Exception ex)
            {
                return (0, null, ex.Message);
            }
        }

        public async Task<(IEnumerable<PurchaseBillDto> Items, int TotalCount)> GetAllPurchaseBillsAsync(int companyId, string search, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_payment_status", paymentStatus);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_PurchaseBill_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<PurchaseBillDto>();
            return (items, totalCount);
        }

        public async Task<PurchaseBillDto> GetPurchaseBillByIdAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_id", id);
            p.Add("p_bill_id", id);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_PurchaseBill_GetById", p, commandType: CommandType.StoredProcedure);
            var bill = await multi.ReadFirstOrDefaultAsync<PurchaseBillDto>();
            if (bill != null)
            {
                var items = await multi.ReadAsync<PurchaseBillItemDto>();
                bill.Items = items.ToList();
            }
            return bill;
        }

        // ── PARTIES (CUSTOMERS & SUPPLIERS) ──────────────────────────────────
        public async Task<(int Id, string Error)> SaveCustomerAsync(int companyId, int id, CustomerDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_customer_name", dto.CustomerName);
            p.Add("p_customer_type", dto.CustomerType ?? "Retail");
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_email", dto.Email);
            p.Add("p_gstin", dto.Gstin);
            p.Add("p_pan", dto.Pan);
            p.Add("p_billing_addr", dto.BillingAddress);
            p.Add("p_shipping_addr", dto.ShippingAddress);
            p.Add("p_city", dto.City);
            p.Add("p_state_code", dto.StateCode);
            p.Add("p_credit_limit", dto.CreditLimit);
            p.Add("p_credit_days", dto.CreditDays);
            p.Add("p_opening_bal", dto.OpeningBalance);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_Customer_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, err);
                var newId = p.Get<int?>("p_new_id") ?? id;
                return (newId, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<(IEnumerable<CustomerDto> Items, int TotalCount)> GetAllCustomersAsync(int companyId, string search, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Customer_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<CustomerDto>();
            return (items, totalCount);
        }

        public async Task<(int Id, string Error)> SaveSupplierAsync(int companyId, int id, SupplierDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_supplier_name", dto.SupplierName);
            p.Add("p_contact_person", dto.ContactPerson);
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_email", dto.Email);
            p.Add("p_gstin", dto.Gstin);
            p.Add("p_pan", dto.Pan);
            p.Add("p_address", dto.Address);
            p.Add("p_city", dto.City);
            p.Add("p_state_code", dto.StateCode);
            p.Add("p_bank_name", dto.BankName);
            p.Add("p_account_no", dto.AccountNo);
            p.Add("p_ifsc", dto.Ifsc);
            p.Add("p_payment_days", dto.PaymentTermsDays);
            p.Add("p_opening_bal", dto.OpeningBalance);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_Supplier_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, err);
                var newId = p.Get<int?>("p_new_id") ?? id;
                return (newId, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<(IEnumerable<SupplierDto> Items, int TotalCount)> GetAllSuppliersAsync(int companyId, string search, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Supplier_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<SupplierDto>();
            return (items, totalCount);
        }

        public async Task<IEnumerable<PartyLedgerItemDto>> GetPartyLedgerAsync(int companyId, string partyType, int partyId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_party_type", partyType);
            p.Add("p_party_id", partyId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            return await connection.QueryAsync<PartyLedgerItemDto>("sp_Bill_Party_GetLedger", p, commandType: CommandType.StoredProcedure);
        }

        // ── DOUBLE-ENTRY ACCOUNTING ──────────────────────────────────────────
        public async Task<(int Id, string VoucherNo, string Error)> SaveJournalVoucherAsync(int companyId, SaveJournalVoucherDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_voucher_date", dto.VoucherDate);
            p.Add("p_narration", dto.Narration);
            p.Add("p_user_id", userId);

            var entriesJson = JsonSerializer.Serialize(dto.Entries ?? new List<JournalVoucherEntryDto>());
            p.Add("p_entries_json", entriesJson);

            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_voucher_no", dbType: DbType.String, size: 100, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_JournalVoucher_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, null, err);

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var vNo = p.Get<string>("p_voucher_no");
                return (newId, vNo, null);
            }
            catch (Exception ex)
            {
                return (0, null, ex.Message);
            }
        }

        public async Task<(IEnumerable<JournalVoucherDto> Items, int TotalCount)> GetAllVouchersAsync(int companyId, string search, string voucherType, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_voucher_type", voucherType);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Voucher_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<JournalVoucherDto>();
            return (items, totalCount);
        }

        public async Task<JournalVoucherDto> GetVoucherByIdAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_voucher_id", id);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Voucher_GetById", p, commandType: CommandType.StoredProcedure);
            var voucher = await multi.ReadFirstOrDefaultAsync<JournalVoucherDto>();
            if (voucher != null)
            {
                var entries = await multi.ReadAsync<JournalVoucherEntryDto>();
                voucher.Entries = entries.ToList();
            }
            return voucher;
        }

        public async Task<IEnumerable<ChartOfAccountDto>> GetAllChartOfAccountsAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);

            return await connection.QueryAsync<ChartOfAccountDto>("sp_Bill_ChartOfAccounts_GetAll", p, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<TrialBalanceItemDto>> GetTrialBalanceAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);

            return await connection.QueryAsync<TrialBalanceItemDto>("sp_Bill_TrialBalance_Get", p, commandType: CommandType.StoredProcedure);
        }

        // ── GST & DASHBOARD ──────────────────────────────────────────────────
        public async Task<GstReportDto> GetGstSummaryAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Gst_GetSummary", p, commandType: CommandType.StoredProcedure);
            var report = new GstReportDto();
            report.RateSummary = (await multi.ReadAsync<GstRateSummaryDto>()).ToList();
            report.Summary3B = (await multi.ReadFirstOrDefaultAsync<Gstr3bSummaryDto>()) ?? new Gstr3bSummaryDto();
            report.HsnSummary = (await multi.ReadAsync<HsnSummaryDto>()).ToList();
            return report;
        }

        public async Task<BillingDashboardMetricsDto> GetDashboardMetricsAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Dashboard_GetMetrics", p, commandType: CommandType.StoredProcedure);
            var metrics = await multi.ReadFirstOrDefaultAsync<BillingDashboardMetricsDto>() ?? new BillingDashboardMetricsDto();
            metrics.TenderBreakdown = (await multi.ReadAsync<KeyValueMetricDto>()).ToList();
            metrics.TopProducts = (await multi.ReadAsync<TopProductMetricDto>()).ToList();
            return metrics;
        }

        // ── STOCK BALANCES & MOVEMENTS ───────────────────────────────────────
        public async Task<IEnumerable<BillingStockItemDto>> GetStockSummaryAsync(int companyId, int warehouseId, bool lowStockOnly)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", warehouseId);
            p.Add("p_low_stock_only", lowStockOnly ? 1 : 0);

            return await connection.QueryAsync<BillingStockItemDto>("sp_Bill_Stock_GetSummary", p, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<BillingStockMovementDto>> GetStockMovementsAsync(int companyId, int productId, int warehouseId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_product_id", productId);
            p.Add("p_warehouse_id", warehouseId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            return await connection.QueryAsync<BillingStockMovementDto>("sp_Bill_Stock_GetMovements", p, commandType: CommandType.StoredProcedure);
        }
    }
}
