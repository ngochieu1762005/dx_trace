/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */

const procedures = [
 {
  id:'DEMO-SOP-1', title:'01 · Cách ly lô và phê duyệt thu hồi',
  summary:'Dừng giao khi phát hiện sự cố, xác định phạm vi theo mã lô và chuyển quản lý quyết định.',
  owner:'Nhân viên kho ghi nhận. Quản lý hoặc chủ không gian xem xét thu hồi.',
  steps:[
   'Trong Truy xuất, mở đúng mã lô và đối chiếu tên hàng, nhà cung cấp, vị trí cùng các phiếu đã giao hoặc đang giữ hàng.',
   'Trong Sự cố & thu hồi, ghi sự cố với thời điểm phát hiện, lý do và nguồn bằng chứng. Đánh dấu kiện hàng tại kho theo quy trình của đơn vị.',
   'Quản lý đối chiếu số đo hoặc phiếu kiểm tra, kiểm tra từng điểm nhận rồi ghi quyết định. Điều phối liên hệ từng điểm bằng kênh đã được đơn vị phê duyệt.',
   'Kiểm tra riêng phiếu chưa giao. Hủy phiếu giữ hàng sau khi xác nhận hàng vẫn ở kho. Ghi nhận từng lần trả trên đúng phiếu đã giao.'
  ],
  exception:'Nếu đã có sự cố mở cho lô, cập nhật hồ sơ đang xử lý. Khi chưa xác định đúng mã lô hoặc phạm vi giao, ghi nội dung cần xác minh và báo quản lý trước khi chốt.',
  example:'SUA-005 có hồ sơ DX-INC-005. So Long Biên, Tây Hồ và Thanh Xuân để phân biệt hàng đã giao với hàng còn giữ tại kho.',
  evidence:'Mã lô, mã sự cố, thời điểm và người quyết định, danh sách điểm nhận, phiếu giao và xác nhận liên hệ.'
 },
 {
  id:'DEMO-SOP-2', title:'02 · Tiếp nhận và nhập lô theo chứng từ',
  summary:'Đối chiếu kiện hàng, phiếu giao của nhà cung cấp và dữ liệu bắt buộc trước khi nhập lô.',
  owner:'Nhân viên nhận hàng kiểm đếm. Người phụ trách ca xử lý sai lệch.',
  steps:[
   'Ghi số chứng từ, nhà cung cấp và thời điểm xe đến. Tách các kiện theo mã lô in trên nhãn trước khi đếm.',
   'So tên sản phẩm, mã lô, hạn dùng, số lượng, đơn vị tính và tình trạng niêm phong với chứng từ. Ghi số thực đếm và nguyên nhân nếu khác phiếu.',
   'Mở Lô hàng → Nhập lô hàng. Nhập mã lô, đối tác, lượng thực nhận, hạn dùng, vị trí và khoảng bảo quản theo hồ sơ sản phẩm của đơn vị.',
   'Mở Truy xuất và đối chiếu lại lô vừa nhập. In tem theo lô rồi quét thử một tem trước khi đưa hàng về vị trí.'
  ],
  exception:'Nếu nhãn không đọc được, thiếu hạn dùng hoặc mã đã có nhưng thông tin khác, tách kiện và báo người phụ trách xác minh. Không lấy mã của lô cùng tên để nhập thay.',
  example:'Lô SUA-001 dùng đơn vị hộp. So với một lô sữa tươi khác trong kho để thấy cùng nhóm sản phẩm vẫn cần tách mã lô và hạn dùng.',
  evidence:'Số chứng từ, người giao và nhận, lượng theo phiếu/lượng thực đếm, hạn dùng, vị trí, lý do xử lý chênh lệch.'
 },
 {
  id:'NET-SOP-0', title:'03 · Nhận thủy sản đông lạnh và bàn giao vị trí',
  summary:'Kiểm kiện, đo tại bàn giao, ghi nhận ngoại lệ và đưa hàng vào đúng khu bảo quản.',
  owner:'Nhân viên giao nhận kiểm bàn giao. Người phụ trách chất lượng xem ngoại lệ.',
  steps:[
   'Kiểm mã TOM hoặc MUC trên kiện với chứng từ. Tách các mã lô, đối chiếu số kiện và đơn vị, ghi tình trạng bao bì và niêm phong.',
   'Ghi thời điểm, giá trị đo, vị trí đo và mã thiết bị theo hướng dẫn của đơn vị. So với khoảng bảo quản đã khai báo trên hồ sơ lô.',
   'Ghi nhận lượng thực nhận và vị trí kho đông Đ1 trong bài thực hành. Chuyển hàng và đối chiếu số kiện giữa khu nhận với vị trí lưu.',
   'Gắn phiếu giao nhận và ghi chú số đo vào hồ sơ nội bộ để ca sau tra được nguồn gốc.'
  ],
  exception:'Nếu đo ngoài khoảng cấu hình, nghi nhầm thiết bị hoặc kiện rách, tách phần liên quan và báo người phụ trách. Khi lô đã tồn tại, ghi sự cố trên đúng lô để chặn xuất trong lúc chờ xử lý.',
  example:'So mã và đơn vị của TOM với MUC trên danh sách lô. Dùng hồ sơ đã tồn tại để xem cách phiếu giao và dữ liệu nhiệt độ được truy lại.',
  evidence:'Mã lô, số kiện, giờ bàn giao, người đo, mã thiết bị, kết quả đo và vị trí lưu.'
 },
 {
  id:'NET-SOP-1', title:'04 · Chọn lô xuất theo hạn dùng (FEFO)',
  summary:'Ưu tiên lô còn đủ điều kiện và hết hạn sớm hơn, rồi đối chiếu lại lượng giữ và đã giao.',
  owner:'Nhân viên soạn hàng kiểm lô. Điều phối xác nhận điểm nhận và số lượng.',
  steps:[
   'Mở Lô hàng, lọc theo sản phẩm rồi so hạn dùng của các lô đang hoạt động có lượng khả dụng.',
   'Đối chiếu hạn ghi trên nhãn với hệ thống. Chọn lô có hạn dùng sớm nhất trong các lô đáp ứng điều kiện của đơn hàng.',
   'Lập phiếu xuất và chọn đúng điểm nhận. Khi giữ hàng thành công, đối chiếu lại lượng khả dụng và dán mã phiếu lên kiện.',
   'Chỉ xác nhận giao khi kiện thực tế đã bàn giao, sau khi kiểm lại mã lô và số lượng.'
  ],
  exception:'Nếu lô bị cách ly sau khi giữ hàng, dừng bàn giao và báo điều phối. Hủy phiếu giữ nếu kiện chưa rời kho và lập phiếu mới cho lô thay thế đã được xác nhận.',
  example:'Tìm TRA-101 đến TRA-104, sắp theo hạn dùng và ghi lô nào được ưu tiên ở ngày diễn tập. Dùng trạng thái hiện tại trên màn hình.',
  evidence:'Mã đơn/phiếu, lô đã chọn, hạn dùng, lượng giữ, điểm nhận và lý do nếu chọn lô khác.'
 },
 {
  id:'NET-SOP-2', title:'05 · Bàn giao hàng dễ dập và ghi nhận chênh lệch',
  summary:'Đếm theo đơn vị trên phiếu, kiểm tình trạng bao gói và ghi nhận số nhận thực tế.',
  owner:'Nhân viên xuất kho và người nhận cùng đối chiếu tại bàn giao.',
  steps:[
   'Đối chiếu điểm nhận, mã phiếu, mã lô và đơn vị tính trước khi mở kiện. Đếm theo khay hoặc đơn vị ghi trên phiếu.',
   'Kiểm tình trạng bao gói, niêm phong, kiện móp hoặc rách. Tách phần bị ảnh hưởng để người nhận đối chiếu.',
   'Ghi số nguyên vẹn, số nghi hỏng và phần chênh lệch vào biên bản. Đính kèm ảnh vào hồ sơ lô hoặc sự cố nếu có.',
   'Tra cứu lô để kiểm phiếu khác cùng đợt. Chuyển biên bản cho điều phối trước khi chốt phiếu có sai lệch.'
  ],
  exception:'Nếu phiếu trên hệ thống đã ghi giao nhưng biên bản khác số lượng, báo quản lý đối chiếu và ghi lý do. Tránh tạo thêm một phiếu giao để bù mà chưa xác minh.',
  example:'Mở DAU-101 để tra các điểm nhận và hồ sơ sự cố trước khi dùng lô dâu làm tình huống bàn giao.',
  evidence:'Phiếu xuất, số khay giao và nhận, ảnh kiện nếu có, thời điểm cùng xác nhận hai bên.'
 },
 {
  id:'NET-SOP-3', title:'06 · Đối soát hàng thu về theo điểm nhận',
  summary:'Tách lượng đã giao, lượng đã nhận trả và lượng còn phải thu của từng phiếu.',
  owner:'Điều phối theo dõi liên hệ. Nhân viên kho ghi nhận thực nhận. Quản lý đối soát khi đóng.',
  steps:[
   'Mở sự cố đã phê duyệt thu hồi. Liệt kê các phiếu đã giao theo điểm nhận và số lượng giao trên từng phiếu.',
   'Khi xe trả hàng đến, đếm thực nhận theo đơn vị của phiếu. Ghi đúng mã phiếu, số trả lần này và thời điểm nhận vào hồ sơ.',
   'Với từng điểm, tính còn phải thu bằng số đã giao trừ tổng lượng đã nhận trả. So riêng với phiếu chưa giao bị giữ trong kho.',
   'Đối chiếu biên bản nhận hàng, trạng thái phiếu và lượng còn lại. Chuyển quản lý xem xét đóng sau khi đối soát.'
  ],
  exception:'Nếu điểm nhận báo trả nhiều hơn số còn lại hoặc không rõ mã phiếu, tạm dừng ghi nhận và đối chiếu chứng từ trước khi nhập.',
  example:'Ban đầu SUA-005 giao 50 hộp, đã nhận trả 17 và còn 33. Phiếu giữ 12 hộp chưa giao được theo dõi riêng. Số thực tế trong kho thực hành có thể đã thay đổi.',
  evidence:'Danh sách phiếu, số đã giao, lịch sử từng lần nhận trả, phiếu bị hủy và người xác nhận đối soát.'
 },
 {
  id:'SOP-07', title:'07 · Kiểm định chất lượng và liên kết sự cố',
  summary:'Lập phiếu trên Quality Portal, thẩm định bằng người khác và mở sự cố nếu cần cách ly.',
  owner:'Nhân viên lập phiếu. Quản lý hoặc chủ kho khác người lập thẩm định.',
  steps:[
   'Mở Quality Portal trong đúng vùng kho. Chọn lô từ danh sách và kiểm mã, tên hàng, hạn dùng.',
   'Ghi kết quả quan sát, tiêu chí đang kiểm, thời điểm và nguồn bằng chứng. Gửi phiếu thẩm định.',
   'Người thẩm định đọc chứng từ và ghi kết quả cùng lý do. Với phiếu không đạt, người có quyền dùng Cách ly & mở sự cố để liên kết đúng lô.',
   'Quay về Lô hàng hoặc Sự cố & thu hồi. Đối chiếu mã lô, trạng thái, hồ sơ liên kết và các phiếu giữ hàng đang bị ảnh hưởng.'
  ],
  exception:'Nếu lô có sự cố đang mở, đối chiếu hồ sơ được liên kết. Nếu khác phiên bản phiếu hoặc không tìm thấy lô, tải lại và xác minh thay vì chuyển một phiếu theo mã gần giống.',
  example:'Trong diễn tập, chọn một lô còn hoạt động để thực hành kiểm định. Dùng tài khoản khác thẩm định và quan sát thay đổi ở danh sách lô.',
  evidence:'Mã phiếu kiểm định, mã lô, người lập và thẩm định, lý do, mã sự cố liên kết.'
 },
 {
  id:'SOP-08', title:'08 · Xử lý cảnh báo nhiệt độ ngoài khoảng',
  summary:'Xác minh đúng đầu dò, lô, khoảng cấu hình và thời gian trước khi chuyển xử lý.',
  owner:'Nhân viên theo dõi thiết bị xác minh. Quản lý xử lý quyết định đối với lô.',
  steps:[
   'Mở Thiết bị, chọn đầu dò, đối chiếu mã lô và vị trí vật lý. Mở lịch sử nhiệt độ để ghi thời điểm và các giá trị liên quan.',
   'So giá trị với khoảng bảo quản trên hồ sơ lô. Kiểm dữ liệu gắn đúng thiết bị và đối chiếu quan sát tại kho theo quy trình đơn vị.',
   'Mở hồ sơ lô và kiểm trạng thái cách ly. Nếu có sự cố, cập nhật thông tin điều tra tại hồ sơ đó và báo người có quyền.',
   'Xác minh phiếu chưa giao và điểm đã nhận. Lưu các mốc đo và thao tác để bàn giao ca.'
  ],
  exception:'Nếu không có số đo mới, xử lý như gián đoạn tín hiệu, kiểm nguồn và kết nối trước. Không dùng số đo cũ để kết luận nhiệt độ hiện tại.',
  example:'DAU-101 có chuỗi số đo vượt khoảng cấu hình trong bộ mẫu. So ba số cuối với thời điểm và trạng thái lô.',
  evidence:'Mã lô, mã đầu dò, giờ ghi nhận, các mẫu liên quan, khoảng đã cấu hình và người kiểm tra.'
 },
 {
  id:'SOP-09', title:'09 · Kiểm kê và báo chênh lệch tồn',
  summary:'Ghi số đếm theo từng mã lô và tách lượng đang giữ khỏi lượng khả dụng.',
  owner:'Nhân viên kiểm kê đếm thực tế. Quản lý kiểm tra phiếu và duyệt phương án xử lý.',
  steps:[
   'Xác định khu, thời điểm kiểm và người kiểm. Tạm thống nhất mốc đối chiếu với người đang soạn hàng.',
   'Đếm riêng kiện khả dụng, kiện đã giữ và kiện cách ly theo từng mã lô. Ghi đơn vị cùng vị trí.',
   'Mở Lô hàng và Giao nhận để đối chiếu phiếu giữ, giao, hủy quanh thời điểm kiểm. Chụp hoặc xuất bảng theo quy trình đơn vị.',
   'Lập biên bản chênh lệch, ghi nguyên nhân đã xác minh và người xử lý. Chuyển quản lý theo dõi đến khi có quyết định.'
  ],
  exception:'Nếu phát hiện phiếu đang đổi trạng thái hoặc đếm nhầm đơn vị, cập nhật thời điểm, đếm lại và đối chiếu từ chứng từ gốc.',
  example:'Chọn một lô còn hoạt động có cả phiếu giao và phiếu đang giữ. Giải thích tại sao tồn khả dụng thấp hơn lượng nhập.',
  evidence:'Mã lô, vị trí, số đếm, số hệ thống, thời điểm đối chiếu, phiếu liên quan và lý do chênh lệch.'
 },
 {
  id:'SOP-10', title:'10 · Dán tem QR và truy xuất hai chiều',
  summary:'Kiểm tem mở đúng lô, xem nguồn nhập và các điểm đã nhận theo từng phiếu.',
  owner:'Nhân viên phụ trách nhãn đối chiếu mã; điều phối dùng hồ sơ khi truy xuất.',
  steps:[
   'Tìm đúng mã lô trong Truy xuất. Đối chiếu tên sản phẩm, nhà cung cấp và hạn dùng với nhãn gốc.',
   'Tạo tem QR từ hồ sơ lô. Trước khi dán hàng loạt, quét thử một tem và so mã mở lên với kiện.',
   'Khi truy xuôi, xem các phiếu giao, điểm nhận, số lượng và trạng thái. Khi truy ngược, xem nguồn nhập và hồ sơ nhà cung cấp.',
   'Ghi mã lô và danh sách phiếu cần đối chiếu trong biên bản hoặc yêu cầu khách hàng.'
  ],
  exception:'Nếu tra mã vạch ra nhiều lô, dùng mã lô trên kiện để chọn đúng. Khi không quét được, đối chiếu bằng mắt và tra theo mã lô.',
  example:'Quét tem SUA-005 rồi đối chiếu nhà cung cấp và hai điểm đã nhận hàng. Xem phiếu Thanh Xuân để phân biệt trạng thái giữ hàng.',
  evidence:'Mã lô, kết quả quét thử, phiếu nguồn nhập và các phiếu giao liên quan.'
 },
 {
  id:'SOP-11', title:'11 · Kiểm tra đầu dò mất tín hiệu',
  summary:'Phân biệt thiết bị ngừng gửi với tình huống giá trị đo vượt khoảng.',
  owner:'Người theo dõi thiết bị kiểm tín hiệu. Quản lý quyết định bước tiếp theo với lô.',
  steps:[
   'Chọn đúng đầu dò trong Thiết bị và ghi lại số đo cuối, thời gian, lô gắn kèm cùng vị trí.',
   'Kiểm nguồn, Wi-Fi và tình trạng thiết bị tại chỗ. Nếu thiết bị có nhật ký cục bộ, ghi lại khoảng mất kết nối.',
   'Sau khi kết nối lại, đối chiếu mốc thời gian các mẫu mới. Ghi riêng khoảng thời gian thiếu dữ liệu để bàn giao.',
   'Nếu có dấu hiệu thiết bị hỏng hoặc liên tục mất kết nối, lập yêu cầu bảo trì và ghi thiết bị, vị trí, triệu chứng.'
  ],
  exception:'Nếu cần thay khóa thiết bị, người có quyền tạo hoặc thu hồi khóa theo luồng quản lý thiết bị. Không lưu khóa trong SOP hoặc biên bản.',
  example:'Chọn một đầu dò có mốc đọc cũ rồi tìm một thiết bị có mốc đọc mới hơn. So giờ ghi nhận thay vì chỉ so nhiệt độ.',
  evidence:'Mã đầu dò, thời điểm gián đoạn, bước kiểm tra đã làm, mốc phục hồi hoặc mã yêu cầu bảo trì.'
 },
 {
  id:'SOP-12', title:'12 · Bảo trì thiết bị và xác nhận bàn giao',
  summary:'Mô tả thiết bị, tình trạng, mức ưu tiên và bằng chứng nghiệm thu sau sửa.',
  owner:'Nhân viên lập yêu cầu. Quản lý hoặc chủ kho khác người lập duyệt.',
  steps:[
   'Mở Nghiệp vụ mở rộng → Yêu cầu bảo trì thiết bị. Ghi thiết bị, vị trí, triệu chứng, mức ưu tiên và chi phí dự kiến.',
   'Gửi duyệt. Người duyệt kiểm ảnh hoặc lỗi quan sát, thời gian thiết bị cần dừng và ảnh hưởng đến công việc.',
   'Ghi việc sửa thực tế, kết quả chạy thử và người bàn giao. Chuyển Hoàn tất khi kết quả đã được kiểm.',
   'Liên kết mã hồ sơ trong bàn giao ca. Nếu có lô chịu ảnh hưởng, đối chiếu riêng trong hồ sơ lô hoặc sự cố.'
  ],
  exception:'Nếu thiết bị chưa chạy ổn định sau sửa, giữ hồ sơ mở và ghi rõ bước chưa đạt. Khi hồ sơ quá hạn, báo người phụ trách và ghi hạn xử lý mới trong kế hoạch ca.',
  example:'Mở DEMO-OPS-M001 để thấy yêu cầu máy nén quá hạn. DEMO-OPS-M003 là hồ sơ sửa xe đẩy đã hoàn tất.',
  evidence:'Mã yêu cầu, người lập và duyệt, hành động sửa, kết quả thử và thời điểm bàn giao.'
 },
 {
  id:'SOP-13', title:'13 · Đề nghị mua sắm và chuyển cấp duyệt',
  summary:'Ghi đề nghị, số tiền dự kiến, mục đích và người chịu trách nhiệm duyệt.',
  owner:'Nhân viên lập yêu cầu. Quản lý và chủ kho duyệt theo ngưỡng của mô hình.',
  steps:[
   'Mở Đề nghị mua sắm. Ghi tên vật tư, mục đích, số tiền dự kiến và chứng từ tham chiếu trong nội dung.',
   'Đối chiếu với yêu cầu đang mở trước khi gửi duyệt. Người khác kiểm lý do mua và mức chi.',
   'Theo mô hình mẫu, đề nghị trên 5 triệu đồng được chuyển cấp để chủ kho xem xét. Ghi quyết định cùng lý do khi bước xử lý yêu cầu.',
   'Khi việc mua hoàn tất, lưu thông tin giao hàng và đối chiếu với yêu cầu đã duyệt.'
  ],
  exception:'Nếu số tiền hoặc chủng loại thay đổi sau duyệt, ghi lại thay đổi và báo người có thẩm quyền trước khi dùng quyết định cũ.',
  example:'DEMO-OPS-P002 đề nghị mua đầu dò kho lạnh B với 7,8 triệu đồng và đang ở bước chuyển cấp.',
  evidence:'Mã đề nghị, báo giá tham chiếu, số tiền, người duyệt, quyết định và chứng từ nhận hàng.'
 },
 {
  id:'SOP-14', title:'14 · Tiếp nhận khiếu nại hoặc yêu cầu truy xuất',
  summary:'Ghi yêu cầu, tìm đúng lô và phiếu giao rồi phản hồi bằng thông tin đã kiểm chứng.',
  owner:'Điều phối tiếp nhận. Quản lý xem phản hồi hoặc quyết định mở sự cố.',
  steps:[
   'Ghi thời điểm, đơn vị liên hệ, nội dung và yêu cầu cụ thể trong Nghiệp vụ mở rộng → Yêu cầu khách hàng.',
   'Tìm mã lô và phiếu giao từ chứng từ khách cung cấp. Kiểm điểm nhận, thời điểm nhận và lượng đã giao.',
   'Nếu cần xử lý chất lượng, chuyển đầu mối liên quan và ghi mã sự cố hoặc kiểm định khi có.',
   'Ghi nội dung phản hồi, người xử lý, thời điểm gửi và xác nhận đã tiếp nhận nếu có.'
  ],
  exception:'Nếu thiếu mã lô hoặc chứng từ, yêu cầu thông tin bổ sung. Tránh dùng lô trùng tên để gửi hồ sơ cho khách.',
  example:'DEMO-OPS-C002 ghi yêu cầu từ Tây Hồ về hồ sơ truy xuất SUA-005.',
  evidence:'Mã yêu cầu, nội dung, phiếu giao tham chiếu, bước xử lý, nội dung và thời điểm phản hồi.'
 },
 {
  id:'SOP-15', title:'15 · Bàn giao ca kho và danh sách việc mở',
  summary:'Chốt những việc ca sau cần xử lý theo mã hồ sơ, mức ưu tiên và người nhận bàn giao.',
  owner:'Người trực ca lập danh sách. Người nhận ca xác nhận từng hạng mục còn mở.',
  steps:[
   'Mở Việc cần làm và ghi mốc chốt ca. Tách phiếu giữ hàng, sự cố mở, việc quá hạn và thiết bị cần theo dõi.',
   'Với mỗi việc, ghi mã lô hoặc hồ sơ, trạng thái hiện tại, việc tiếp theo, người phụ trách và thời điểm phải kiểm lại.',
   'Ca sau mở ít nhất một hồ sơ theo mã để xác nhận thông tin. Ghi ai nhận, lúc nào và việc nào cần báo quản lý.',
   'Cập nhật khi hồ sơ đổi trạng thái. Giữ bản bàn giao đã chốt để đối chiếu nếu ca sau phát hiện khác biệt.'
  ],
  exception:'Khi thiếu người tiếp nhận việc khẩn, chuyển quản lý trực và lưu mốc đã liên hệ.',
  example:'Đưa DX-INC-005, một phiếu giữ hàng và DEMO-OPS-M001 vào cùng biên bản, mỗi việc có một bước tiếp theo.',
  evidence:'Ca giao/nhận, mốc chốt, mã hồ sơ, người phụ trách, hạn kiểm lại và xác nhận nhận ca.'
 },
 {
  id:'SOP-16', title:'16 · Quản lý thành viên và phân quyền kho',
  summary:'Cấp quyền đúng email và vai trò, kiểm trạng thái chờ, đối chiếu khi bàn giao tài khoản.',
  owner:'Chủ không gian thêm thành viên và thay đổi quyền theo yêu cầu đã phê duyệt.',
  steps:[
   'Xác nhận email đăng nhập dùng cho công việc, vai trò cần cấp và người phê duyệt yêu cầu.',
   'Mở Cài đặt không gian → Thêm thành viên. Chọn đúng vai trò và đối chiếu email trong mục Đang chờ đăng nhập.',
   'Sau lần đăng nhập đầu tiên, tải lại trang và kiểm thành viên, vai trò, kho truy cập. Dùng tài khoản thử để đối chiếu quyền theo nhiệm vụ.',
   'Khi đổi ca, đổi nhiệm vụ hoặc kết thúc công việc, kiểm lại danh sách và ghi trước/sau của quyền đã thay đổi.'
  ],
  exception:'Nếu email chưa rời danh sách chờ, đối chiếu email thực tế trên phiên đăng nhập. Kiểm tra đúng tài khoản và kho trước khi cấp quyền khác.',
  example:'Mời một tài khoản thực hành với vai trò Nhân viên kho rồi so bảng chờ và bảng thành viên sau khi tài khoản đó đăng nhập.',
  evidence:'Email, vai trò, thời điểm cấp hoặc đổi quyền, người yêu cầu và kết quả kiểm tra.'
 },
 {
  id:'SOP-17', title:'17 · Kiểm tra máy quét và quản lý tem hỏng',
  summary:'Xác định lỗi tem, camera hoặc dữ liệu đầu vào bằng cách thử quét song song với tra thủ công.',
  owner:'Nhân viên soạn hàng kiểm tem. Điều phối duyệt việc thay tem khi có nghi ngờ về mã lô.',
  steps:[
   'Kiểm tra mã lô in chữ và mã trên phiếu. Chụp tem lỗi để đối chiếu, ghi tình trạng mờ, nhăn hoặc bong.',
   'Thử quét ở mục Truy xuất. Nếu camera không đọc, nhập mã lô in chữ và so với hồ sơ.',
   'Khi đã xác nhận đúng lô, tạo lại tem từ hồ sơ lô, dán theo quy định tại kho và quét thử trước khi tiếp tục soạn hàng.',
   'Lập yêu cầu bảo trì nếu nhiều tem từ cùng máy in liên tục lỗi. Ghi số phiếu và mẫu tem để thử lại sau sửa.'
  ],
  exception:'Nếu mã chữ và kết quả quét chỉ tới hai lô khác nhau, giữ kiện riêng để xác minh với người phụ trách.',
  example:'Dùng trường hợp tem SUA-005 đọc được bằng tay nhưng ảnh QR bị mờ để thực hành đối chiếu hai cách tra.',
  evidence:'Ảnh tem, mã lô đối chiếu, phiếu liên quan, máy in hoặc máy quét, người xác nhận tem thay.'
 },
 {
  id:'SOP-18', title:'18 · Ghi nhận và lưu biên bản kiểm tra kho',
  summary:'Chuẩn hóa tài liệu theo mã lô, thời điểm, người thực hiện và bằng chứng có thể tra lại.',
  owner:'Người lập kiểm tra đủ thông tin. Người phụ trách ca xác nhận và bàn giao hồ sơ.',
  steps:[
   'Ghi tiêu đề, mã lô hoặc mã hồ sơ, khu vực, thời điểm, người kiểm và mục đích kiểm tra.',
   'Ghi kết quả theo từng mục và dẫn số phiếu, ảnh hoặc sự cố làm căn cứ. Tách dữ kiện quan sát khỏi kết luận của người duyệt.',
   'Ghi hành động tiếp theo, thời hạn, người phụ trách và cách xác nhận đã hoàn tất.',
   'Lưu SOP trong Tài liệu. Nếu là ảnh hoặc biên bản của một lô, gắn tệp vào hồ sơ liên quan để tra lại theo mã.'
  ],
  exception:'Nếu thiếu chứng từ tại thời điểm lập, đánh dấu mục cần bổ sung và giao người phụ trách. Chỉ ghi đã xác nhận khi có kết quả đối chiếu.',
  example:'Soạn biên bản diễn tập với lô SUA-005, mã sự cố DX-INC-005 và bảng số lượng theo điểm nhận.',
  evidence:'Biên bản có mốc kiểm tra, tài liệu tham chiếu, người lập, người xác nhận và việc còn mở.'
 }
];

function contentOf({summary,owner,steps,exception,example,evidence}) {
 return [summary,'Phụ trách\n'+owner,'Thao tác\n'+steps.map((step,index)=>`${index+1}. ${step}`).join('\n'),
  'Ngoại lệ và chuyển xử lý\n'+exception,'Tình huống trong Kho thực hành\n'+example,
  'Hồ sơ cần lưu\n'+evidence,
  'SOP mô phỏng của An Nhiên Foods. Đối chiếu điều kiện và thẩm quyền của đơn vị trước khi áp dụng ngoài kho thực hành.'].join('\n\n');
}

// The original text identifies stock documents that can be refreshed safely.
const legacy = {
  "DEMO-SOP-1": {
    "title": "SOP mẫu: xử lý thu hồi",
    "content": "1. Ghi nhận sự cố và cách ly lô.\n2. Quản lý kiểm tra bằng chứng, phê duyệt thu hồi.\n3. Hủy phiếu chưa giao; liên hệ điểm nhận và xác nhận hàng đã nhận trả.\n4. Đối soát hết phiếu trước khi đóng sự cố. Lô vẫn bị chặn xuất.\nĐây là quy trình minh họa, cần tổ chức phê duyệt trước khi áp dụng."
  },
  "DEMO-SOP-2": {
    "title": "SOP mẫu: nhập kho và hạn dùng",
    "content": "Kiểm tra nhà cung cấp, mã lô, số lượng, hạn dùng và ngưỡng bảo quản. Ưu tiên xuất lô gần hết hạn. Không xuất lô đang cách ly hoặc hết hạn."
  },
  "NET-SOP-0": {
    "title": "SOP mẫu · Tiếp nhận thủy sản đông lạnh",
    "content": "Đối chiếu mã TOM hoặc MUC trên kiện với phiếu nhận. Ghi nhiệt độ tại bàn giao, kiểm tra niêm phong và chuyển vào kho đông Đ1. Khi vượt ngưỡng trên hồ sơ lô, mở sự cố trước khi xuất."
  },
  "NET-SOP-1": {
    "title": "SOP mẫu · Xuất hàng theo hạn dùng",
    "content": "Lọc lô đang hoạt động còn tồn và còn hạn. So sánh ngày hết hạn giữa các đợt nhập cùng sản phẩm. Lập phiếu cho điểm nhận rồi kiểm tra lại tồn khả dụng."
  },
  "NET-SOP-2": {
    "title": "SOP mẫu · Bàn giao hàng dễ dập",
    "content": "Đếm khay dâu, đối chiếu mã đợt nhập và tình trạng bao gói. Ghi nhận khay hỏng khi bàn giao. Tra cứu lô để tìm các điểm nhận khác cùng đợt."
  },
  "NET-SOP-3": {
    "title": "SOP mẫu · Đối soát hàng thu về",
    "content": "Mở hồ sơ thu hồi, đối chiếu số đã giao và đã trả ở từng điểm. Ghi nhận từng lần trả, hủy phiếu chưa giao và kiểm tra số còn phải thu trước khi đóng."
  }
};

export function isTrainingDocument(id) {
 return procedures.some(procedure=>procedure.id===id);
}

export function addTrainingDocuments(state, now) {
 const documents = new Map(state.documents.map(doc=>[doc.id,doc]));
 for (const procedure of procedures) {
  const {id,title}=procedure;
  if(state.deletedTrainingDocuments?.includes(id))continue;
  const doc=documents.get(id), original=legacy[id];
  if (doc && (!original || doc.title!==original.title || doc.content!==original.content)) continue;
  const content=contentOf(procedure);
  if (doc) Object.assign(doc,{title,content});
  else state.documents.push({id,title,content,created:now});
 }
}
