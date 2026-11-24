using System;
using MySql.Data.MySqlClient;

class Program
{
    static void Main()
    {
        string connStr = "Server=50.7.144.138;Port=3306;Database=admin_zyro;User=zyro_us777;Password=AdDsFn5_^6r4cubh;CharSet=utf8mb4;";
        try
        {
            using (var connection = new MySqlConnection(connStr))
            {
                connection.Open();
                Console.WriteLine("Connected to remote DB.");

                // Update Table
                string alterSql = @"
                    ALTER TABLE commerce_config 
                    DROP COLUMN cat_categories,
                    DROP COLUMN cat_brands,
                    DROP COLUMN cat_variants,
                    ADD COLUMN website_ordering_mode TINYINT(1) NOT NULL DEFAULT 3;
                ";
                
                try
                {
                    using (var cmd = new MySqlCommand(alterSql, connection))
                    {
                        cmd.ExecuteNonQuery();
                        Console.WriteLine("Table altered successfully.");
                    }
                }
                catch(Exception ex)
                {
                    Console.WriteLine("Table alter failed (might have been altered already): " + ex.Message);
                }

                // Update SP: sp_SaveCommerceConfig
                string saveSpSql = @"
DROP PROCEDURE IF EXISTS sp_SaveCommerceConfig;
CREATE PROCEDURE sp_SaveCommerceConfig(
    IN p_company_id              INT UNSIGNED,
    IN p_inv_management          TINYINT(1),
    IN p_ord_partial_dispatch    TINYINT(1),
    IN p_ord_multiple_dispatches TINYINT(1),
    IN p_ord_multiple_tracking   TINYINT(1),
    IN p_dlr_dealer_management   TINYINT(1),
    IN p_dlr_dealer_login        TINYINT(1),
    IN p_dlr_dealer_pricing      TINYINT(1),
    IN p_fs_visit_management     TINYINT(1),
    IN p_fs_gps_checkin          TINYINT(1),
    IN p_fs_order_on_behalf      TINYINT(1),
    IN p_cust_customer_login     TINYINT(1),
    IN p_cust_guest_checkout     TINYINT(1),
    IN p_cust_wishlist           TINYINT(1),
    IN p_pay_payment_gateway     TINYINT(1),
    IN p_pay_cod                 TINYINT(1),
    IN p_web_blogs               TINYINT(1),
    IN p_web_testimonials        TINYINT(1),
    IN p_web_seo                 TINYINT(1),
    IN p_website_ordering_mode   TINYINT(1)
)
BEGIN
    INSERT INTO commerce_config (
        company_id,
        inv_management,
        ord_partial_dispatch, ord_multiple_dispatches, ord_multiple_tracking,
        dlr_dealer_management, dlr_dealer_login, dlr_dealer_pricing,
        fs_visit_management, fs_gps_checkin, fs_order_on_behalf,
        cust_customer_login, cust_guest_checkout, cust_wishlist,
        pay_payment_gateway, pay_cod,
        web_blogs, web_testimonials, web_seo, website_ordering_mode
    ) VALUES (
        p_company_id,
        p_inv_management,
        p_ord_partial_dispatch, p_ord_multiple_dispatches, p_ord_multiple_tracking,
        p_dlr_dealer_management, p_dlr_dealer_login, p_dlr_dealer_pricing,
        p_fs_visit_management, p_fs_gps_checkin, p_fs_order_on_behalf,
        p_cust_customer_login, p_cust_guest_checkout, p_cust_wishlist,
        p_pay_payment_gateway, p_pay_cod,
        p_web_blogs, p_web_testimonials, p_web_seo, p_website_ordering_mode
    )
    ON DUPLICATE KEY UPDATE
        inv_management          = p_inv_management,
        ord_partial_dispatch    = p_ord_partial_dispatch,
        ord_multiple_dispatches = p_ord_multiple_dispatches,
        ord_multiple_tracking   = p_ord_multiple_tracking,
        dlr_dealer_management   = p_dlr_dealer_management,
        dlr_dealer_login        = p_dlr_dealer_login,
        dlr_dealer_pricing      = p_dlr_dealer_pricing,
        fs_visit_management     = p_fs_visit_management,
        fs_gps_checkin          = p_fs_gps_checkin,
        fs_order_on_behalf      = p_fs_order_on_behalf,
        cust_customer_login     = p_cust_customer_login,
        cust_guest_checkout     = p_cust_guest_checkout,
        cust_wishlist           = p_cust_wishlist,
        pay_payment_gateway     = p_pay_payment_gateway,
        pay_cod                 = p_pay_cod,
        web_blogs               = p_web_blogs,
        web_testimonials        = p_web_testimonials,
        web_seo                 = p_web_seo,
        website_ordering_mode   = p_website_ordering_mode;
END;
                ";

                using (var cmd = new MySqlCommand(saveSpSql, connection))
                {
                    cmd.ExecuteNonQuery();
                    Console.WriteLine("sp_SaveCommerceConfig updated successfully.");
                }

                Console.WriteLine("Done.");
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("Error: " + ex.Message);
        }
    }
}
