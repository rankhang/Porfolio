(()=>{
  const toggle=document.getElementById('language');
  const vi=localStorage.getItem('ovs-language')==='vi';
  toggle.onclick=()=>{
    localStorage.setItem('ovs-language',vi?'en':'vi');
    location.reload();
  };
  if(!vi)return;
  document.documentElement.lang='vi';
  toggle.lang='en';toggle.title='English';toggle.textContent='EN';
  const words=new Map(`Home|Trang chủ
Skip to content|Chuyển đến nội dung
Pickup soccer.|Đá bóng giao lưu.
Local friends.|Gặp gỡ bạn bè.
Join Orlando’s Vietnamese soccer community. Find the next game, save your spot and see who’s playing.|Tham gia cộng đồng bóng đá người Việt tại Orlando. Xem lịch, giữ chỗ và xem ai sẽ ra sân.
How to play|Cách tham gia
Join the group|Tham gia nhóm
Register with a name your friends recognize. An organizer will approve your request.|Đăng ký bằng tên bạn bè thường gọi bạn. Ban tổ chức sẽ duyệt yêu cầu của bạn.
Save your spot|Giữ chỗ
Vote yes to play. If the game is full, you’ll join the waitlist.|Chọn Có để tham gia. Nếu trận đã đủ người, bạn sẽ vào danh sách chờ.
Meet your team|Xem đội của bạn
Check your jersey color and formation before heading to the field.|Xem màu áo và đội hình trước khi ra sân.
No previous games yet.|Chưa có trận nào trước đây.
Create a game to start collecting votes.|Tạo trận để mọi người đăng ký tham gia.
Forgot password?|Quên mật khẩu?
Show password|Hiện mật khẩu
Hide password|Ẩn mật khẩu
Games|Lịch đấu
FAQ & game rules|Hỏi đáp và quy định
FAQ topics|Chủ đề hỏi đáp
← Games|← Lịch đấu
← Home|← Trang chủ
Joining a game|Đăng ký đá bóng
Deadlines & cancellations|Thời hạn và hủy suất
Teams & jerseys|Chia đội và màu áo
After the game|Sau trận đấu
Back to top ↑|Về đầu trang ↑
How do I get a spot?|Làm sao để đăng ký một suất đá?
Open Home for the next game or choose a date in Games. Select “Yes, I’m in” and look for “You’re in” on the game card. A waiting list number means you’re still waiting for a spot.|Vào Trang chủ để xem trận sắp tới hoặc chọn ngày trong Lịch đấu. Nhấn “Có, mình đá” rồi kiểm tra xem thẻ trận đấu đã hiện “Đã đăng ký” chưa. Nếu thấy số thứ tự trong danh sách chờ, bạn vẫn đang chờ suất.
Why can’t I see any games after signing up?|Tại sao tôi đã tạo tài khoản mà chưa thấy lịch đấu?
An organizer needs to approve your membership first. Select “Check status” on Home to see whether you’ve been approved. If you’ve lost access, contact an organizer.|Quản lý cần duyệt yêu cầu tham gia của bạn trước. Vào Trang chủ và nhấn “Kiểm tra trạng thái” để xem bạn đã được duyệt chưa. Nếu trước đây bạn xem được lịch nhưng giờ không vào được, hãy liên hệ quản lý.
What happens when the game is full?|Nếu trận đấu đã đủ người thì sao?
Select “Join waiting list.” When a spot opens, the next person in line moves up automatically until the game’s promotion cutoff. After that, an organizer handles replacements. Check the bell for a confirmation before heading to the field.|Nhấn “Vào danh sách chờ”. Khi có suất trống, hệ thống sẽ tự động đôn người tiếp theo lên cho đến hạn bổ sung cầu thủ. Sau thời điểm đó, quản lý sẽ chọn người thay thế. Trước khi ra sân, hãy nhấn biểu tượng chuông để kiểm tra xem bạn đã có suất chưa.
Can I bring more than one guest?|Tôi có thể mời nhiều khách không?
Once you have a confirmed spot, open Game details and choose “Bring guests” while voting is open. Enter one name per line. An organizer reviews each guest separately. Approval order determines who gets a spot or joins the waiting list.|Khi đã có suất và bình chọn vẫn mở, hãy vào Chi tiết trận và chọn “Mời khách”. Nhập mỗi tên trên một dòng. Quản lý sẽ duyệt từng người. Khách được xếp suất hoặc vào danh sách chờ theo thứ tự được duyệt.
When does voting close?|Khi nào hết hạn bình chọn?
Check the deadline on the game card. The default is 12 hours before kickoff, but organizers can change it. If the captain draft starts earlier, voting closes immediately.|Xem hạn bình chọn trên thẻ trận đấu. Mặc định, bình chọn đóng 12 giờ trước giờ bóng lăn. Quản lý có thể thay đổi thời hạn này. Nếu các đội trưởng bắt đầu chọn người sớm hơn, bình chọn sẽ đóng ngay lúc đó.
Do I have to confirm twice?|Tôi có cần xác nhận hai lần không?
No. During the last 24 hours, select “Yes, I’m still in” to help organizers plan. You keep your spot even if you skip this step. The bell shows reminders about voting, confirming your plans and kickoff.|Không bắt buộc. Trong 24 giờ trước trận, bạn có thể nhấn “Tôi vẫn tham gia” để quản lý dễ sắp xếp. Nếu bỏ qua bước này, bạn vẫn giữ suất. Nhấn biểu tượng chuông để xem lời nhắc bình chọn, xác nhận lại và giờ thi đấu.
How do I cancel or change my vote?|Làm sao để hủy suất hoặc đổi lựa chọn?
While voting is open, select “No, I’m out.” After voting closes, use “Cancel my spot” or “Leave waiting list.” If the cancellation deadline has passed, contact an organizer.|Khi bình chọn còn mở, chọn “Không tham gia”. Sau khi bình chọn đóng, chọn “Hủy đăng ký” hoặc “Rời danh sách chờ”. Nếu đã quá hạn hủy, hãy liên hệ quản lý.
Canceling also releases your guests’ spots and cancels their requests. If you rejoin while voting is open, you’ll get a new place in line.|Khi bạn hủy, khách của bạn cũng mất suất và các yêu cầu đang chờ duyệt sẽ bị hủy. Nếu đăng ký lại khi bình chọn còn mở, bạn sẽ được xếp lại theo thứ tự mới.
What counts as a late cancellation or a no-show?|Khi nào bị tính là hủy muộn hoặc vắng mặt?
Giving up a confirmed spot within 24 hours of kickoff counts as one late cancellation for that game. Leaving the waiting list doesn’t count. If you miss the game without canceling, an organizer can record a no-show. You can review your attendance in Profile.|Nếu đã có suất và hủy trong vòng 24 giờ trước trận, bạn sẽ bị tính một lần hủy muộn cho trận đó. Rời danh sách chờ không bị tính. Nếu bạn không đến và không báo hủy, quản lý có thể ghi nhận bạn vắng mặt. Bạn có thể xem lịch sử tham gia trong Hồ sơ.
Why am I confirmed but not on a team?|Tại sao tôi đã có suất mà chưa được chia đội?
Everyone starts on one list for that game. An organizer can split players into two balanced teams or choose two captains. Captains take turns picking one player at a time until the list is empty.|Mỗi trận có một danh sách chung. Quản lý có thể chia người thành hai đội cân bằng hoặc chọn hai đội trưởng. Hai đội trưởng lần lượt chọn mỗi lượt một người cho đến khi hết danh sách.
Which shirt should I wear?|Tôi nên mặc áo màu gì?
Open Teams and choose the game date. Look for the color next to your team’s name or on your game card. If a color hasn’t been set, check the game instructions or ask an organizer.|Vào Chia đội và chọn ngày thi đấu. Xem màu áo bên cạnh tên đội hoặc trên thẻ trận đấu. Nếu chưa có màu áo, hãy xem hướng dẫn của trận đấu hoặc hỏi quản lý.
Why do two names share one spot?|Vì sao một vị trí có hai tên?
“Khang / Pete” means Khang and Pete take turns playing in that spot. A 9v9 game has nine players per side on the field, including the goalkeeper. An 11v11 game has eleven. The signup limit can be higher to allow substitutes.|“Khang / Pete” nghĩa là Khang và Pete thay phiên nhau đá ở vị trí đó. Sân 9v9 có chín người mỗi đội trên sân, tính cả thủ môn. Sân 11v11 có mười một người mỗi đội. Số suất đăng ký có thể cao hơn để có người thay phiên.
Who can change the formation?|Ai có thể thay đổi đội hình?
Members can view both sides in Teams. Before kickoff, captains can arrange their own side and organizers can edit both. A draft can still change. An organizer publishes the lineup and everyone gets a notification.|Thành viên có thể xem cả hai đội trong mục Chia đội. Trước trận, đội trưởng được sắp xếp đội mình và quản lý được chỉnh cả hai đội. Đội hình dự kiến vẫn có thể thay đổi. Khi quản lý công bố đội hình, mọi người sẽ nhận được thông báo.
How do I vote for Man of the Match?|Làm sao để bình chọn cầu thủ xuất sắc nhất trận?
Open the game after an organizer posts the final score. If you played, you can vote for one other participant, including a guest. You can change your vote. Tied leaders share the award.|Mở trận đấu sau khi quản lý đăng kết quả. Nếu đã thi đấu, bạn có thể bình chọn cho một cầu thủ khác, kể cả khách. Bạn có thể đổi lựa chọn. Nếu nhiều người cùng có số phiếu cao nhất, họ sẽ cùng nhận danh hiệu.
Where can I see my stats?|Tôi xem thống kê cá nhân ở đâu?
Open “Player stats” in Games or Profile. Wins, draws, losses, goals and assists come from posted results. If something looks wrong, tell an organizer which game to check.|Mở “Thống kê cầu thủ” trong Lịch đấu hoặc Hồ sơ. Số trận thắng, hòa, thua, bàn thắng và kiến tạo được tính từ các kết quả đã đăng. Nếu có sai sót, hãy báo cho quản lý biết trận nào cần kiểm tra.
IN PROGRESS|ĐANG THI ĐẤU
Vote for Man of the Match|Bình chọn cầu thủ xuất sắc nhất trận
Owner|Chủ nhóm
Membership requests|Yêu cầu tham gia
Confirm you know the player. Email addresses are unverified.|Hãy xác nhận bạn biết người này. Địa chỉ email chưa được xác minh.
Use the name your friends know. An organizer will approve your request.|Dùng tên bạn bè thường gọi. Quản lý sẽ duyệt yêu cầu tham gia.
Waiting for approval|Đang chờ duyệt
Your request was sent. An organizer will review it before you can see games.|Đã gửi yêu cầu. Bạn sẽ xem được các trận sau khi quản lý duyệt.
Check status|Kiểm tra trạng thái
Updates automatically|Tự động cập nhật
Formation & jersey|Đội hình và màu áo
Formation presets|Sơ đồ có sẵn
Formation preset|Sơ đồ có sẵn
Existing pairs stay together. Extra players share a spot.|Các cặp cũ vẫn giữ nguyên. Cầu thủ dư sẽ đá luân phiên.
Rearrange this team and pair extra players as substitutes?|Sắp xếp lại đội hình và ghép cầu thủ dư để thay phiên nhau?
Apply formation|Áp dụng sơ đồ
Jersey color|Màu áo
Choose color|Chọn màu
Your jersey|Áo của bạn
Save color|Lưu màu áo
White|Trắng
Black|Đen
Red|Đỏ
Blue|Xanh dương
Green|Xanh lá
Yellow|Vàng
Orange|Cam
Purple|Tím
Pink|Hồng
Voting deadline|Hạn bình chọn
Voting closes|Hạn bình chọn
Voting closed|Đã đóng bình chọn
Starting the captain draft closes voting immediately.|Bình chọn sẽ đóng ngay khi đội trưởng bắt đầu chọn người.
Voting closes within 24 hours. Are you playing?|Còn chưa đến 24 giờ để bình chọn. Bạn có tham gia không?
Still playing? Confirm your plans before kickoff.|Bạn vẫn tham gia chứ? Hãy xác nhận lại trước giờ bóng lăn.
Still playing?|Bạn vẫn tham gia chứ?
Yes, I’m still in|Tôi vẫn tham gia
✓ Reconfirmed|✓ Đã xác nhận lại
Reconfirmed|Đã xác nhận lại
Awaiting reply|Chờ phản hồi
Attendance reconfirmed.|Đã xác nhận lại việc tham gia.
Players keep their spots even if they haven’t replied.|Cầu thủ chưa phản hồi vẫn được giữ chỗ.
Withdrawing now counts as a late cancellation.|Hủy lúc này sẽ được tính là hủy muộn.
Contact your organizer to cancel.|Liên hệ quản lý để hủy.
Late cancellation|Hủy muộn
Release this spot and record a late cancellation?|Nhường suất này và ghi nhận hủy muộn?
Voting stays closed during the captain draft.|Bình chọn phải đóng khi đội trưởng đang chọn người.
Late cancellations and no-shows|Hủy muộn và vắng mặt
Late cancellations count once per game when a confirmed player withdraws within 24 hours of kickoff.|Hủy trong vòng 24 giờ trước trận đấu được tính là hủy muộn, mỗi trận chỉ tính một lần.
No incidents recorded.|Chưa có trường hợp nào.
Final score|Tỉ số chung cuộc
Goals and assists|Bàn thắng và kiến tạo
Goals|Bàn thắng
Assists|Kiến tạo
Player|Cầu thủ
Post result|Đăng kết quả
Update result|Cập nhật kết quả
View result|Xem kết quả
Save the final score and open voting?|Lưu tỉ số và mở bình chọn?
Each team needs at least one player.|Mỗi đội cần ít nhất một cầu thủ.
Winner|Đội thắng
Draw|Hòa
Man of the Match|Cầu thủ xuất sắc nhất trận
No votes yet.|Chưa có phiếu bầu.
Choose a player|Chọn cầu thủ
Your vote|Lựa chọn của bạn
Vote|Bình chọn
Votes|Số phiếu
Update vote|Đổi lựa chọn
Vote saved.|Đã lưu bình chọn.
Result saved.|Đã lưu kết quả.
Team updated.|Đã cập nhật đội.
Player stats|Thống kê cầu thủ
Played|Số trận
Wins|Thắng
Draws|Hòa
Losses|Thua
Stats will appear after the first result.|Thống kê sẽ hiển thị sau khi có kết quả đầu tiên.
Final score posted. Vote for Man of the Match.|Đã có kết quả. Hãy bình chọn cầu thủ xuất sắc nhất trận.
Teams|Chia đội
Profile|Hồ sơ
Admin|Quản lý
Members|Thành viên
Invites|Lời mời
Settings|Cài đặt
Main|Menu chính
Notifications|Thông báo
Account and appearance|Tài khoản và giao diện
Toggle dark mode|Đổi giao diện sáng tối
Edit profile|Sửa hồ sơ
Create group|Tạo nhóm
Sign out|Đăng xuất
Development preview|Bản dùng thử
Try organizer view|Thử vai trò quản lý
Try member view|Thử vai trò thành viên
NEXT GAME|TRẬN SẮP TỚI
GAME DETAILS|CHI TIẾT TRẬN ĐẤU
You’re in|Đã đăng ký
Open|Đang mở
Closed|Đã đóng
Full|Đã đủ người
Soon|Sắp mở
Scheduled|Đã lên lịch
Opens soon|Sắp mở đăng ký
Waitlist open|Nhận đăng ký chờ
Waitlist|Danh sách chờ
Organizer review|Chờ xét duyệt
Join game|Đăng ký đá
Join waiting list|Vào danh sách chờ
Leave waiting list|Rời danh sách chờ
Cancel my spot|Hủy đăng ký
Game details|Chi tiết trận
Cancel your registration?|Bạn muốn hủy đăng ký?
Your spot may be offered to the next waiting player.|Suất của bạn có thể được chuyển cho người tiếp theo trong danh sách chờ.
Keep my spot|Giữ chỗ
Cancel registration|Hủy đăng ký
Coming up|Sắp tới
All games →|Tất cả →
← All games|← Tất cả các trận
Recent games|Trận gần đây
Group notice|Thông báo nhóm
No upcoming games|Chưa có trận sắp tới
Check back when your organizer posts a game.|Quay lại khi quản lý đăng trận mới nhé.
Upcoming|Sắp tới
Previous and cancelled|Đã qua và đã hủy
Share game|Chia sẻ
Copy for Messenger|Sao chép tin nhắn cho Messenger
Game day|Ngày thi đấu
Checking the Orlando forecast…|Đang xem dự báo tại Orlando…
National Weather Service ↗|Cơ quan thời tiết Hoa Kỳ ↗
Confirmed players|Đã đăng ký
Available spot|Chỗ trống
Game information|Thông tin trận đấu
Get directions ↗|Chỉ đường ↗
Waiting list|Danh sách chờ
Nobody is waiting.|Không có ai đang chờ.
Confirmed|Đã xác nhận
Pending|Đang chờ
Waitlisted|Đang chờ
Cancelled|Đã hủy
Completed|Đã kết thúc
Draft|Bản nháp
Published|Đã công bố
Unpublished|Chưa công bố
Mark all read|Đánh dấu tất cả đã đọc
You’re all caught up.|Bạn đã xem hết thông báo.
Kickoff is within two hours|Trận đấu sẽ bắt đầu trong vòng hai giờ tới
You’re off the waiting list and confirmed|Bạn đã có suất thi đấu
You’re confirmed|Bạn đã có suất thi đấu
You joined the waiting list|Bạn đã vào danh sách chờ
Registration cancelled|Đã hủy đăng ký
Registration is open|Đã mở đăng ký
Game cancelled|Trận đấu đã hủy
New game scheduled|Đã lên lịch trận mới
Game details updated|Đã cập nhật thông tin trận
New weekly game|Trận mới hằng tuần
Bring a friend (+1)|Rủ thêm bạn (+1)
Guest names|Tên khách
Guest cancelled|Đã hủy suất của khách
Your guests|Khách của bạn
Bring guests|Mời khách
Add more guests|Mời thêm khách
Remove this guest?|Hủy suất của khách này?
Cancelling your spot also cancels all your guests.|Nếu bạn hủy đăng ký, tất cả khách của bạn cũng sẽ bị hủy.
Enter one name per line. Each guest needs organizer approval and may be waitlisted.|Mỗi dòng một tên. Quản lý sẽ duyệt từng khách. Khách có thể vào danh sách chờ.
Request guest spots|Đăng ký cho khách
Enter one guest per line, up to 45 characters each.|Mỗi dòng một tên, tối đa 45 ký tự.
Use a different name for each guest, including earlier requests.|Vui lòng nhập tên khác nhau cho từng khách, kể cả những người đã đăng ký trước đó.
Approved guests join the roster or waiting list in approval order.|Khách vào danh sách thi đấu hoặc danh sách chờ theo thứ tự được duyệt.
Request a guest spot|Xin thêm suất cho khách
Request sent to the organizer.|Đã gửi yêu cầu cho quản lý.
Guest updated.|Đã cập nhật thông tin khách.
Awaiting approval|Chờ duyệt
Remove guest|Hủy suất của khách
Remove your guest?|Hủy suất của khách?
Guest requests|Yêu cầu thêm khách
Guest approval requested|Có khách chờ duyệt
Guest request declined|Yêu cầu thêm khách bị từ chối
Your guest is confirmed|Khách của bạn đã có suất
Your guest joined the waiting list|Khách của bạn đã vào danh sách chờ
Approve|Duyệt
Decline|Từ chối
Manage group|Quản lý nhóm
Manage roster →|Quản lý danh sách →
View game →|Xem trận →
Roster|Danh sách
Edit|Sửa
Duplicate|Tạo bản sao
＋ Create game|＋ Tạo trận
Create game|Tạo trận
Edit game|Sửa trận
Game title|Tên trận
Field|Sân
Start|Bắt đầu
End|Kết thúc
Player limit|Số người tối đa
Status|Trạng thái
All times are local to your group.|Thời gian theo múi giờ của nhóm.
Scheduled games open automatically when signups begin.|Trận đã lên lịch sẽ tự mở đăng ký đúng giờ.
Repeat weekly|Lặp lại hằng tuần
Schedules four weeks ahead. Each game has its own roster.|Lên lịch trước bốn tuần. Mỗi trận có danh sách riêng.
Signup times and cancellation rules|Thời gian đăng ký và quy định hủy
Signups open|Mở đăng ký
Signups close|Đóng đăng ký
Last time to cancel|Hạn hủy
Stop filling spots automatically|Hạn tự động đôn người từ danh sách chờ
Leave the last two fields blank to allow cancellations and automatic replacements until kickoff.|Để trống hai mục cuối để cho phép hủy và tự động bổ sung người đến giờ bóng lăn.
Address and game notes|Địa chỉ và ghi chú
Address|Địa chỉ
Description|Mô tả
Instructions|Hướng dẫn
Save as draft|Lưu bản nháp
Publish game|Đăng trận
Save changes|Lưu thay đổi
Cancel game|Hủy trận
Game drafts|Trận chưa đăng
Back to games|Quay lại danh sách trận
Only organizers can see drafts. Publishing notifies the group.|Chỉ quản lý mới xem được bản nháp. Khi bạn đăng trận, cả nhóm sẽ nhận được thông báo.
Edit draft →|Sửa bản nháp →
Draft saved.|Đã lưu bản nháp.
Game published.|Đã đăng trận.
Live|Đang diễn ra
No formations available.|Chưa có đội hình.
Choose an end time in the future.|Chọn thời gian kết thúc trong tương lai.
This game has changed. Refresh before saving.|Thông tin trận đã thay đổi. Hãy tải lại trang trước khi lưu.
Cancel|Hủy
Skip this date|Hủy trận này
Stop weekly schedule|Dừng lịch hằng tuần
Stop creating new games? Existing dates will stay on the calendar.|Dừng tạo trận mới? Các trận đã lên lịch sẽ được giữ lại.
Cancel this game and notify the group? Other dates will stay scheduled.|Hủy trận này và thông báo cho nhóm? Các trận khác vẫn giữ nguyên.
Shares change with the roster.|Số tiền thay đổi theo số người đá.
Activity|Hoạt động
Upcoming games|Các trận sắp tới
No games scheduled.|Chưa có lịch đấu.
No upcoming games.|Chưa có trận sắp tới.
Past and cancelled games|Trận đã qua và đã hủy
Group members|Thành viên nhóm
Removing a member cancels their upcoming spots and blocks group access. You can restore access later.|Xóa thành viên sẽ hủy các suất sắp tới và chặn quyền truy cập nhóm. Bạn có thể khôi phục quyền truy cập sau.
Search by name|Tìm theo tên
Record|Ghi nhận
NotRecorded|Chưa ghi nhận
NoShow|Vắng mặt
ExcusedAbsence|Vắng có phép
Game saved.|Đã lưu trận.
Roster updated.|Đã cập nhật danh sách.
This game was cancelled.|Đã hủy trận này.
Weekly scheduling stopped. Existing games are unchanged.|Đã dừng lịch hằng tuần. Các trận hiện có được giữ nguyên.
Members can view draft formations. Publish to notify everyone.|Thành viên có thể xem đội hình dự kiến. Công bố để thông báo cho mọi người.
Copy this link now. It is shown only once.|Sao chép liên kết ngay. Liên kết chỉ hiện một lần.
No changes yet.|Chưa có thay đổi.
Link copied.|Đã sao chép liên kết.
Players|Cầu thủ
Team selection|Chia đội
Formations|Đội hình
Advanced settings|Cài đặt nâng cao
Choose a member|Chọn thành viên
Auto balance|Chia đội tự động
Split confirmed players into two teams by headcount and skill.|Chia đều cầu thủ đã đăng ký thành hai đội theo số lượng và trình độ.
Confirm at least two players first.|Cần ít nhất hai cầu thủ đã đăng ký.
Player skill levels|Trình độ cầu thủ
Only organizers see ratings. 1 is beginner, 3 is intermediate and 5 is advanced. Guests default to 3.|Chỉ quản lý xem được điểm. 1 là mới chơi, 3 là trung bình, 5 là nâng cao. Khách mặc định là 3.
Save|Lưu
Saved.|Đã lưu.
Balance into 2 teams|Chia đều thành 2 đội
Choose game|Chọn trận
Team setup|Cách chia đội
Split confirmed players into two teams by headcount and skill, or let captains pick.|Chia người đã đăng ký thành hai đội theo số lượng và trình độ, hoặc để đội trưởng chọn.
Use Manage roster to start a captain draft.|Vào Quản lý danh sách để đội trưởng chọn người.
View only|Chỉ xem
Formations will appear when players are assigned to teams.|Đội hình sẽ hiển thị khi cầu thủ được chia đội.
Two teams ready. Review before publishing.|Đã chia thành hai đội. Kiểm tra trước khi công bố.
End this game’s captain draft and replace its picks and formations with two balanced teams?|Dừng lượt chọn của đội trưởng và chia lại hai đội cho trận này? Các lượt chọn và sơ đồ hiện tại sẽ bị thay thế.
Keep the first two teams, remove the extra teams and reset this game’s formations?|Giữ hai đội đầu, xóa các đội còn lại và đặt lại sơ đồ cho trận này?
Rebalance this game? This replaces its assignments, pairs and formations.|Chia lại đội cho trận này? Các cặp và sơ đồ hiện tại sẽ bị thay thế.
Team setup changed. Review the current game and try again.|Đội hình đã thay đổi. Kiểm tra lại trận này và thử lại.
Replace team assignments with a balanced draft? Review before publishing.|Chia lại đội cho cân bằng? Kiểm tra trước khi công bố nhé.
Draft ready. Review the teams before publishing.|Đã chia đội. Kiểm tra trước khi công bố nhé.
Team name|Tên đội
Team size|Số người mỗi đội
Add team|Thêm đội
Color|Màu
Publish teams|Công bố đội hình
Captain draft|Đội trưởng chọn người
Open captain draft|Mở lượt chọn cầu thủ
Choose two captains. They take turns picking one player at a time.|Chọn hai đội trưởng. Mỗi đội trưởng lần lượt chọn một cầu thủ.
Confirm two members to choose captains.|Cần hai thành viên đã đăng ký để chọn đội trưởng.
First pick|Chọn trước
Second pick|Chọn sau
Choose captain|Chọn đội trưởng
Start draft|Bắt đầu chọn
Replace current lineups and return everyone except the captains to the player list?|Xóa đội hình hiện tại và đưa tất cả trừ hai đội trưởng về danh sách chờ chọn?
Choose two different confirmed members.|Chọn hai thành viên khác nhau đã đăng ký.
← Game details|← Chi tiết trận
Play as|Thử vai
Pick|Chọn
Your turn|Đến lượt bạn
Waiting for|Đang chờ
Choose one player. The other captain picks next.|Chọn một cầu thủ. Lượt tiếp theo thuộc về đội trưởng bên kia.
The list updates automatically after each pick.|Danh sách tự cập nhật sau mỗi lượt chọn.
Available players|Cầu thủ chưa được chọn
All players picked|Đã chọn hết cầu thủ
Everyone has a team.|Mọi người đều đã có đội.
View formations|Xem đội hình
Review and publish|Xem lại và công bố
Draft closed|Đã kết thúc chọn người
Waiting for a replacement captain|Đang chờ đội trưởng mới
New captain|Đội trưởng mới
Wait for your turn.|Hãy đợi đến lượt bạn.
Your turn to pick|Đến lượt bạn chọn người
You pick first. Open the captain draft.|Bạn chọn trước. Mở trang chọn cầu thủ.
You pick second. Open the captain draft.|Bạn chọn sau. Mở trang chọn cầu thủ.
All players picked. Arrange your formation.|Đã chọn đủ người. Hãy sắp xếp đội hình.
Reconnecting to the draft…|Đang kết nối lại…
Team captain|Đội trưởng
Captain|Đội trưởng
Save captain|Lưu đội trưởng
No captain|Chưa có đội trưởng
Captain updated.|Đã cập nhật đội trưởng.
Captain assignment ended|Bạn không còn là đội trưởng
You’re captain. Open Teams to set your formation.|Bạn là đội trưởng. Mở Chia đội để sắp xếp đội hình.
You’re captain. An organizer will publish your changes.|Bạn là đội trưởng. Quản lý sẽ công bố các thay đổi.
Captains can edit their team’s formation. Organizers publish the lineup.|Đội trưởng có thể sắp xếp đội hình của đội mình. Quản lý sẽ công bố đội hình.
Drag a player onto a teammate or tap two players to share a spot. Tap a pair to separate them.|Kéo cầu thủ lên đồng đội hoặc chạm vào hai người để thay phiên nhau. Chạm vào cặp để tách.
Separate|Tách cặp
Member|Thành viên
Edit formation →|Sửa đội hình →
Manage roster|Quản lý danh sách
Formation|Đội hình
Drag a player or use the arrow keys. Publish after moving players.|Kéo cầu thủ hoặc dùng phím mũi tên. Công bố khi chỉnh xong.
Save lineup image|Tải ảnh đội hình
No upcoming teams published yet.|Chưa công bố đội hình cho các trận sắp tới.
Assign|Xếp đội
Unassigned|Chưa xếp đội
Register a member|Đăng ký cho thành viên
Add to roster|Thêm vào danh sách
Promote|Đưa vào sân
Remove|Xóa
Remove this player from the game?|Xóa người này khỏi trận đấu?
Remove from group|Xóa khỏi nhóm
Restore|Khôi phục
Find a member|Tìm thành viên
No matching members.|Không tìm thấy thành viên.
Private invitations|Lời mời riêng
Days until expiry|Số ngày hiệu lực
Create invite link|Tạo liên kết mời
Copy or share invite|Sao chép hoặc chia sẻ lời mời
Revoke|Thu hồi
Recent activity|Hoạt động gần đây
My profile|Hồ sơ của tôi
Manage sign-in →|Quản lý đăng nhập →
First name|Tên
Last name|Họ
Display name|Tên hiển thị
Any|Bất kỳ
Profile photo URL (HTTPS)|Liên kết ảnh đại diện (HTTPS)
Group members will see your display name and profile image.|Thành viên sẽ thấy tên hiển thị và ảnh của bạn.
Save profile|Lưu hồ sơ
Participation history|Lịch sử tham gia
Attended|Có mặt
✓ Attended|✓ Có mặt
No show|Vắng mặt
Excused|Vắng có phép
Group name|Tên nhóm
Default field|Sân mặc định
Default players|Số người mặc định
Duration in minutes|Thời lượng (phút)
Time zone|Múi giờ
Save group|Lưu nhóm
Group description and notice|Mô tả và thông báo nhóm
Accept invitation|Chấp nhận lời mời
Register|Đăng ký
Sign in|Đăng nhập
Log in|Đăng nhập
Are you playing?|Bạn có tham gia không?
Choose captains|Chọn đội trưởng
Yes, I’m in|Có, mình đá
No, I’m out|Không tham gia
You voted no|Bạn đã chọn không
You voted no.|Bạn đã chọn không.
Not playing|Không tham gia
Field format|Loại sân
Custom|Tùy chỉnh
The player limit includes substitutes. Extra players join the waiting list.|Giới hạn tính cả cầu thủ dự bị. Người đăng ký thêm sẽ vào danh sách chờ.
Pair substitutes to fit the field.|Ghép cặp để thay phiên nhau trên sân.
Create your account|Tạo tài khoản
Create an account|Tạo tài khoản
Create account|Tạo tài khoản
Email address|Địa chỉ email
Join Orlando Viet Soccer with the name your friends know you by.|Tham gia Orlando Viet Soccer bằng tên bạn bè thường gọi bạn.
Share signup link|Chia sẻ liên kết đăng ký
Access is unavailable. Please contact an organizer.|Bạn chưa có quyền truy cập. Vui lòng liên hệ ban tổ chức.
Join Orlando Viet Soccer and sign up for the next game.|Tham gia Orlando Viet Soccer và đăng ký trận đấu tiếp theo.
At least 6 characters. A longer password is safer.|Ít nhất 6 ký tự. Mật khẩu dài hơn sẽ an toàn hơn.
Sign in instead|Đăng nhập
Welcome back|Chào mừng bạn trở lại
Sign in to your Orlando Viet Soccer account.|Đăng nhập vào tài khoản Orlando Viet Soccer.
Remember me|Ghi nhớ đăng nhập
Reset password|Đặt lại mật khẩu
Send reset link|Gửi liên kết đặt lại mật khẩu
Email|Email
Password|Mật khẩu
Confirm password|Xác nhận mật khẩu
Remember me?|Ghi nhớ đăng nhập?
Forgot your password?|Quên mật khẩu?
Find your group|Tìm nhóm
Play pickup soccer.|Đá bóng cùng bạn bè.
Join your pickup group|Tham gia nhóm bóng đá
Make plans with your group and claim your next spot.|Lên lịch cùng nhóm và đăng ký trận tiếp theo.
Open the invitation link from your organizer, or start a group of your own.|Mở liên kết mời của quản lý hoặc tạo nhóm mới.`.split('\n').map(line=>line.split('|')));
  const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const days='Sun Mon Tue Wed Thu Fri Sat'.split(' ');
  function translate(s){
    if(words.has(s))return words.get(s);
    if(s.includes(' · '))return s.split(' · ').map(translate).join(' · ');
    const month=months.findIndex(m=>m.toUpperCase()===s);
    if(month>=0)return 'Th'+(month+1);
    return s.replace(/^(\d+) late cancellations$/,'$1 lần hủy muộn').replace(/^(\d+) yes$/, '$1 tham gia').replace(/^(\d+) no$/, '$1 vắng').replace(/ field spots$/, ' chỗ trên sân').replace(/^Pick (\d+)$/, 'Lượt $1').replace(/^(\d+) registrations$/,'$1 lần đăng ký').replace(/^(\d+) cancelled$/,'$1 lần hủy').replace(/^(\d+) no-shows$/,'$1 lần vắng mặt').replace(/^(\d+) completed$/,'Đã kết thúc $1 trận')
      .replace(/^Remove (.+) from (.+)\? This cancels their upcoming registrations and waiting list spots. Past attendance stays on record.$/,'Xóa $1 khỏi $2? Các suất sắp tới và suất chờ sẽ bị hủy. Lịch sử tham gia vẫn được giữ lại.')
      .replace(/^Hi, /,'Chào ').replace(/^(\d+) attended$/,'Đã đá $1 trận').replace(/^My history$/,'Lịch sử')
      .replace(/^Waitlist #/,'Chờ #').replace(/^Opens in /,'Mở sau ').replace(/^(\d+) spots? left$/,'Còn $1 chỗ')
      .replace(/^(\d+) on the waiting list$/,'$1 người đang chờ').replace(/(\d) players$/,'$1 người')
      .replace(/(\d) confirmed$/,'$1 đã đăng ký').replace(/(\d) waiting$/,'$1 đang chờ').replace(/(\d) free$/,'$1 chỗ trống')
      .replace(/^All times in /,'Múi giờ ')
      .replace(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*, /,(_,d)=>(d==='Sun'?'CN':'Thứ '+(days.indexOf(d)+1))+', ')
      .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d+)\b/,(_,m,d)=>d+'/'+(months.indexOf(m)+1));
  }
  function localize(node){
    if(node.nodeType===3){
      const parent=node.parentElement;
      if(!parent||parent.closest('script,style,textarea,[translate=no],.avatar,.brand'))return;
      const source=node.data.trim();
      if(!source)return;
      const result=translate(source);
      if(result!==source){
        if(parent.matches('option:not([value])'))parent.value=parent.textContent;
        node.data=node.data.replace(source,()=>result);
      }
      return;
    }
    if(node.nodeType!==1)return;
    for(const key of ['data-ask','aria-label','placeholder']){
      if(node.hasAttribute(key))node.setAttribute(key,translate(node.getAttribute(key)));
    }
    node.childNodes.forEach(localize);
  }
  localize(document.body);
  new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(localize)))
    .observe(document.body,{childList:true,subtree:true});
})();
