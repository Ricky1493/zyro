using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;
using Dapper;
using Microsoft.Extensions.Configuration;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class Phase7WebsiteRepositories : IPhase7WebsiteRepositories
    {
        private readonly string _connStr;

        public Phase7WebsiteRepositories(IConfiguration config)
        {
            _connStr = config.GetConnectionString("Default") ?? throw new Exception("Connection string missing.");
        }

        public async Task<IEnumerable<PaymentGatewayDto>> GetPaymentGatewaysAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var sql = @"
                SELECT 
                    id AS Id, company_id AS CompanyId, gateway_name AS GatewayName, 
                    merchant_id AS MerchantId, api_key AS ApiKey, api_secret AS ApiSecret, 
                    webhook_url AS WebhookUrl, environment AS Environment, 
                    priority AS Priority, is_active AS IsActive, created_at AS CreatedAt
                FROM payment_gateways
                WHERE company_id = @CompanyId
                ORDER BY priority ASC, id DESC";
            return await connection.QueryAsync<PaymentGatewayDto>(sql, new { CompanyId = companyId });
        }

        public async Task<(int Id, string Error)> SavePaymentGatewayAsync(int companyId, int id, SavePaymentGatewayDto dto)
        {
            using var connection = new MySqlConnection(_connStr);
            await connection.OpenAsync();
            using var transaction = await connection.BeginTransactionAsync();
            try
            {
                if (id == 0)
                {
                    var sql = @"
                        INSERT INTO payment_gateways (
                            company_id, gateway_name, merchant_id, api_key, api_secret, 
                            webhook_url, environment, priority, is_active
                        ) VALUES (
                            @CompanyId, @GatewayName, @MerchantId, @ApiKey, @ApiSecret, 
                            @WebhookUrl, @Environment, @Priority, @IsActive
                        );
                        SELECT LAST_INSERT_ID();";
                    id = await connection.QuerySingleAsync<int>(sql, new {
                        CompanyId = companyId,
                        dto.GatewayName,
                        dto.MerchantId,
                        dto.ApiKey,
                        dto.ApiSecret,
                        dto.WebhookUrl,
                        dto.Environment,
                        dto.Priority,
                        dto.IsActive
                    }, transaction);
                }
                else
                {
                    var sql = @"
                        UPDATE payment_gateways SET
                            gateway_name = @GatewayName,
                            merchant_id = @MerchantId,
                            api_key = @ApiKey,
                            api_secret = @ApiSecret,
                            webhook_url = @WebhookUrl,
                            environment = @Environment,
                            priority = @Priority,
                            is_active = @IsActive
                        WHERE id = @Id AND company_id = @CompanyId";
                    await connection.ExecuteAsync(sql, new {
                        Id = id,
                        CompanyId = companyId,
                        dto.GatewayName,
                        dto.MerchantId,
                        dto.ApiKey,
                        dto.ApiSecret,
                        dto.WebhookUrl,
                        dto.Environment,
                        dto.Priority,
                        dto.IsActive
                    }, transaction);
                }
                
                await transaction.CommitAsync();
                return (id, string.Empty);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return (0, ex.Message);
            }
        }

        public async Task<string> DeletePaymentGatewayAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var affected = await connection.ExecuteAsync(
                "DELETE FROM payment_gateways WHERE id = @Id AND company_id = @CompanyId",
                new { Id = id, CompanyId = companyId });
            return affected > 0 ? string.Empty : "Payment gateway not found.";
        }

        public async Task<EmailSettingsDto?> GetEmailSettingsAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var sql = @"
                SELECT 
                    id AS Id, company_id AS CompanyId, api_username AS ApiUsername, 
                    api_password AS ApiPassword, base_url AS BaseUrl, 
                    sender_id AS SenderId, display_name AS DisplayName, 
                    reply_to_email AS ReplyToEmail, email_enabled AS EmailEnabled
                FROM email_settings
                WHERE company_id = @CompanyId LIMIT 1";
            return await connection.QueryFirstOrDefaultAsync<EmailSettingsDto>(sql, new { CompanyId = companyId });
        }

        public async Task<(int Id, string Error)> SaveEmailSettingsAsync(int companyId, SaveEmailSettingsDto dto)
        {
            using var connection = new MySqlConnection(_connStr);
            var existing = await connection.QueryFirstOrDefaultAsync<int>("SELECT id FROM email_settings WHERE company_id = @CompanyId", new { CompanyId = companyId });
            int id = existing;

            if (existing == 0)
            {
                var sql = @"
                    INSERT INTO email_settings (
                        company_id, api_username, api_password, base_url, 
                        sender_id, display_name, reply_to_email, email_enabled
                    ) VALUES (
                        @CompanyId, @ApiUsername, @ApiPassword, @BaseUrl, 
                        @SenderId, @DisplayName, @ReplyToEmail, @EmailEnabled
                    );
                    SELECT LAST_INSERT_ID();";
                id = await connection.QuerySingleAsync<int>(sql, new {
                    CompanyId = companyId,
                    dto.ApiUsername,
                    dto.ApiPassword,
                    dto.BaseUrl,
                    dto.SenderId,
                    dto.DisplayName,
                    dto.ReplyToEmail,
                    dto.EmailEnabled
                });
            }
            else
            {
                var sql = @"
                    UPDATE email_settings SET
                        api_username = COALESCE(@ApiUsername, api_username),
                        api_password = COALESCE(@ApiPassword, api_password),
                        base_url = COALESCE(@BaseUrl, base_url),
                        sender_id = @SenderId,
                        display_name = @DisplayName,
                        reply_to_email = @ReplyToEmail,
                        email_enabled = @EmailEnabled
                    WHERE id = @Id";
                await connection.ExecuteAsync(sql, new {
                    Id = id,
                    dto.ApiUsername,
                    dto.ApiPassword,
                    dto.BaseUrl,
                    dto.SenderId,
                    dto.DisplayName,
                    dto.ReplyToEmail,
                    dto.EmailEnabled
                });
            }

            return (id, string.Empty);
        }

        public async Task<IEnumerable<SocialMediaLinkDto>> GetSocialMediaLinksAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var sql = @"
                SELECT 
                    id AS Id, company_id AS CompanyId, platform AS Platform, 
                    url AS Url, is_active AS IsActive
                FROM social_media_links
                WHERE company_id = @CompanyId
                ORDER BY platform ASC";
            return await connection.QueryAsync<SocialMediaLinkDto>(sql, new { CompanyId = companyId });
        }

        public async Task<(int Id, string Error)> SaveSocialMediaLinkAsync(int companyId, int id, SaveSocialMediaLinkDto dto)
        {
            using var connection = new MySqlConnection(_connStr);
            if (id == 0)
            {
                var exists = await connection.ExecuteScalarAsync<bool>("SELECT 1 FROM social_media_links WHERE company_id = @CompanyId AND platform = @Platform", new { CompanyId = companyId, dto.Platform });
                if (exists) return (0, "Link for this platform already exists.");

                var sql = @"
                    INSERT INTO social_media_links (company_id, platform, url, is_active) 
                    VALUES (@CompanyId, @Platform, @Url, @IsActive);
                    SELECT LAST_INSERT_ID();";
                id = await connection.QuerySingleAsync<int>(sql, new { CompanyId = companyId, dto.Platform, dto.Url, dto.IsActive });
            }
            else
            {
                var sql = @"
                    UPDATE social_media_links SET
                        url = @Url,
                        is_active = @IsActive
                    WHERE id = @Id AND company_id = @CompanyId";
                await connection.ExecuteAsync(sql, new { Id = id, CompanyId = companyId, dto.Url, dto.IsActive });
            }

            return (id, string.Empty);
        }

        public async Task<string> DeleteSocialMediaLinkAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var affected = await connection.ExecuteAsync(
                "DELETE FROM social_media_links WHERE id = @Id AND company_id = @CompanyId",
                new { Id = id, CompanyId = companyId });
            return affected > 0 ? string.Empty : "Social media link not found.";
        }
    }
}
