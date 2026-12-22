import type {
  EditableOrganizerGallerySlide,
  EditableOrganizerSeasonArchive,
  EditableOrganizerSeasonStory,
} from "@/types/site";

// Only the published results belong here. Private submissions and account records stay offline.
export const season2026Sources = {
  uel: "https://www.uel.edu.vn/sinh-vien-uel-chinh-phuc-giai-nhat-cuoc-thi-attacker-2026",
  projects: "https://giaoducthoidai.vn/nen-tang-quan-tai-san-hoc-dung-tien-cho-gen-z-gianh-quan-quan-attacker-2026-post794389.html",
  shelfCash: "https://tuoitre.vn/sinh-vien-dung-ai-quan-ly-tai-san-lam-ho-chieu-tin-dung-cho-ho-kinh-doanh-100260929173635121.htm",
};

const photos = "https://uel.edu.vn/storage/tin-tuc/nam-2026/thang-9/chung-ket-attacker-2026/";

export const season2026Story: EditableOrganizerSeasonStory = {
  year: "2026",
  image: photos + "uel06112.jpg",
  featuredImage: photos + "anh-2-2.jpg",
  label: { en: "Personal finance and small businesses", vi: "Tài chính cá nhân và hộ kinh doanh" },
  title: {
    en: "CocoMelon wins Attacker 2026 with CocoWealthy",
    vi: "CocoMelon giành giải Nhất Attacker 2026 với dự án CocoWealthy",
  },
  body: {
    en: "On 29 September 2026, five teams presented their projects at the University of Economics and Law in Ho Chi Minh City. The winning team designed a financial education and investment tracker for young adults.",
    vi: "Ngày 29/09/2026, năm đội tranh tài tại Trường Đại học Kinh tế – Luật, TP.HCM. Dự án đoạt giải Nhất giúp người trẻ học cách quản lý tài chính và theo dõi các khoản đầu tư.",
  },
  stats: [
    { en: "1,500+ students", vi: "Hơn 1.500 thí sinh" },
    { en: "5 finalists", vi: "5 đội chung kết" },
  ],
};

export const season2026Gallery: EditableOrganizerGallerySlide = {
  year: "2026",
  image: season2026Story.image,
  label: { en: "Finals · 29 September", vi: "Chung kết · 29 tháng 9" },
  title: season2026Story.title,
  description: {
    en: "The finalists, judges and organizers at the close of Attacker 2026. Photo by UEL.",
    vi: "Các đội chung kết, Ban Giám khảo và Ban Tổ chức tại lễ bế mạc Attacker 2026. Ảnh: UEL.",
  },
};

export const season2026Archive: EditableOrganizerSeasonArchive = {
  year: "2026",
  overviewTitle: {
    en: "From individual qualifiers to a live pitch",
    vi: "Từ bài thi cá nhân đến phần bảo vệ dự án",
  },
  overview: [
    {
      en: "The University of Economics and Law and IDG organized the competition for more than 1,500 students from around 92 universities across Vietnam. Teams qualified for the project report round based on their members’ individual scores.",
      vi: "Cuộc thi do Trường Đại học Kinh tế – Luật và Tập đoàn Dữ liệu Quốc tế (IDG) phối hợp tổ chức, thu hút hơn 1.500 thí sinh từ khoảng 92 trường đại học trên cả nước. Điểm thi cá nhân của các thành viên quyết định đội nào vào vòng báo cáo dự án.",
    },
    {
      en: "At the final, judges heard how students would tackle questions such as how a shop can show a lender its earnings and how much stock to order without tying up cash.",
      vi: "Tại chung kết, các đội đề xuất lời giải cho những câu hỏi thực tế. Hộ kinh doanh có thể chứng minh thu nhập với bên cho vay bằng cách nào? Cửa hàng nên nhập bao nhiêu hàng để tránh tồn kho và ứ đọng vốn?",
    },
  ],
  stats: [
    { value: "1,500+", label: { en: "students", vi: "thí sinh" } },
    { value: "≈92", label: { en: "universities", vi: "trường đại học" } },
    { value: "05", label: { en: "finalists", vi: "đội chung kết" } },
    { value: "65M", label: { en: "VND in finalist prizes", vi: "VNĐ tiền thưởng chung kết" } },
  ],
  topTeams: [
    {
      rank: { en: "First prize", vi: "Giải Nhất" },
      name: { en: "CocoMelon", vi: "CocoMelon" },
      projectName: { en: "CocoWealthy", vi: "CocoWealthy" },
      projectDescription: {
        en: "The team combined a personal asset tracker with financial lessons and an AI assistant for young adults.",
        vi: "Nhóm kết hợp công cụ theo dõi tài sản cá nhân với các bài học tài chính và trợ lý AI dành cho người trẻ.",
      },
      members: [],
    },
    {
      rank: { en: "Second prize", vi: "Giải Nhì" },
      name: { en: "MegaMind", vi: "MegaMind" },
      projectName: { en: "BelieveLedger", vi: "BelieveLedger" },
      projectDescription: {
        en: "Small business owners can combine sales and banking records into a credit profile to share with lenders.",
        vi: "Hộ kinh doanh có thể tổng hợp dữ liệu bán hàng và giao dịch ngân hàng thành hồ sơ tín dụng để chia sẻ với bên cho vay.",
      },
      members: [],
    },
    {
      rank: { en: "Third prize", vi: "Giải Ba" },
      name: { en: "FinWings", vi: "FinWings" },
      projectName: { en: "FinSmartScreener", vi: "FinSmartScreener" },
      projectDescription: {
        en: "An AI tool helps individual investors screen Vietnamese stocks using financial data.",
        vi: "Công cụ ứng dụng AI giúp nhà đầu tư cá nhân sàng lọc cổ phiếu Việt Nam dựa trên dữ liệu tài chính.",
      },
      members: [],
    },
    {
      rank: { en: "Honourable mention", vi: "Giải Khuyến khích" },
      name: { en: "FixBug", vi: "FixBug" },
      projectName: { en: "", vi: "" },
      projectDescription: {
        en: "A joint team from RMIT, the University of Economics and Law and Ho Chi Minh University of Banking.",
        vi: "Đội thi quy tụ sinh viên RMIT, Trường Đại học Kinh tế – Luật và Trường Đại học Ngân hàng TP.HCM.",
      },
      members: [],
    },
    {
      rank: { en: "Honourable mention", vi: "Giải Khuyến khích" },
      name: { en: "Robo Trái cây", vi: "Robo Trái cây" },
      projectName: { en: "ShelfCash", vi: "ShelfCash" },
      projectDescription: {
        en: "The proposed tool uses sales, inventory and budget data to help shops decide when to reorder and how much to buy.",
        vi: "Dự án sử dụng dữ liệu bán hàng, tồn kho và ngân sách để gợi ý thời điểm và số lượng hàng cần nhập.",
      },
      members: [],
    },
  ],
  photoSlides: [
    {
      image: photos + "anh-2-2.jpg",
      alt: { en: "Teams presenting at the Attacker 2026 final", vi: "Các đội thuyết trình tại Chung kết Attacker 2026" },
    },
    {
      image: photos + "anh-2.jpg",
      alt: { en: "The judging panel at UEL", vi: "Hội đồng giám khảo tại UEL" },
    },
    {
      image: season2026Story.image,
      alt: { en: "Group photo at the 2026 final", vi: "Ảnh lưu niệm tại Chung kết năm 2026" },
    },
  ],
};
