-- Kiểm tra xem Mixed Mode đã bật chưa (0 = Đã bật, 1 = Chưa bật)
SELECT SERVERPROPERTY('IsIntegratedSecurityOnly') AS ChiDungWindows;

-- Mở khóa sa và đặt đúng mật khẩu của bạn
ALTER LOGIN sa ENABLE;
ALTER LOGIN sa WITH PASSWORD = 'MatKhauSSMSCuaBan', CHECK_POLICY = OFF;