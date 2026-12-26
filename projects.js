// Dữ liệu mẫu và bảng màu biên tập cho Sổ Kỷ Niệm (Bản thân · Cặp đôi · Gia đình · Bạn thân).

const CATEGORY_MAP = {
  all: 'Tất cả',
  solo: 'Bản thân',
  couple: 'Cặp đôi',
  family: 'Gia đình',
  friends: 'Bạn bè',
  pets: 'Thú cưng',
}

const SHARED_SCOPES = ['couple', 'family', 'friends', 'pets']

const PALETTES = [
  { id: 'terracotta', name: 'Cam gạch', surface: '#ff5b36', color: '#14110f' },
  { id: 'cobalt', name: 'Xanh cobalt', surface: '#1039a5', color: '#e6ff7a' },
  { id: 'saffron', name: 'Vàng nắng', surface: '#ffda36', color: '#14110f' },
  { id: 'paper', name: 'Giấy ấm', surface: '#f6f3eb', color: '#161614' },
  { id: 'blush', name: 'Hồng phấn', surface: '#ffd2e2', color: '#7d112a' },
  { id: 'forest', name: 'Xanh rừng', surface: '#114b3c', color: '#fff0a3' },
  { id: 'slate', name: 'Xanh đêm', surface: '#1b4965', color: '#fff2a9' },
]

const IMAGES = {
  soloMorning: '/src/assets/images/mem_solo_morning_1798262044644.jpg',
  coupleDalat: '/src/assets/images/mem_couple_dalat_1798262047897.jpg',
  familyDinner: '/src/assets/images/mem_family_dinner_1798262046990.jpg',
  soloQuiet: '/src/assets/images/mem_solo_quiet_1798262047873.jpg',
  coupleAnniv: '/src/assets/images/mem_couple_anniversary_1798262047770.jpg',
  familyTet: '/src/assets/images/mem_family_tet_1798262047263.jpg',
  friendsCafe: '/src/assets/images/mem_friends_cafe_1798263396672.jpg',
}

const SHARE_MODES = {
  private: 'Riêng tư',
  linked: 'Người liên kết trong ngăn',
  selected: 'Chọn người trong ngăn',
}

const seedMembers = [
  { id: 'member-a', code: 'A', name: 'An', role: 'Chủ trang', accent: '#ff5b36' },
  { id: 'member-b', code: 'B', name: 'Bình', role: 'Người yêu', accent: '#1039a5' },
  { id: 'member-c', code: 'C', name: 'Chi', role: 'Gia đình', accent: '#114b3c' },
  { id: 'member-d', code: 'D', name: 'Dũng', role: 'Bạn thân', accent: '#1b4965' },
]

// Liên kết hai chiều độc lập theo từng ngăn:
// - An ↔ Bình: CHỈ liên kết trong ngăn Cặp đôi
// - An ↔ Chi: CHỈ liên kết trong ngăn Gia đình
// - An ↔ Dũng: CHỈ liên kết trong ngăn Bạn thân
// Ngăn Bản thân (solo) luôn riêng tư tuyệt đối, không bao giờ liên kết.
const seedLinks = [
  {
    id: 'link-couple-member-a__member-b',
    scope: 'couple',
    a: 'member-a',
    b: 'member-b',
    status: 'accepted',
    requestedBy: 'member-a',
  },
  {
    id: 'link-family-member-a__member-c',
    scope: 'family',
    a: 'member-a',
    b: 'member-c',
    status: 'accepted',
    requestedBy: 'member-a',
  },
  {
    id: 'link-friends-member-a__member-d',
    scope: 'friends',
    a: 'member-a',
    b: 'member-d',
    status: 'accepted',
    requestedBy: 'member-a',
  },
]

const seedAlbums = [
  {
    id: 'som-mai',
    storyNo: 1,
    ownerId: 'member-a',
    shareMode: 'private',
    allowedMembers: [],
    allowPhotoReuse: false,
    title: 'Sớm mai',
    category: 'solo',
    categoryLabel: 'Bản thân',
    year: 2026,
    date: '2026-03-14',
    location: 'Quận 1, Sài Gòn',
    people: 'An (A)',
    mood: 'Bình yên, chậm rãi',
    surface: '#ff5b36',
    color: '#14110f',
    cover: IMAGES.soloMorning,
    alt: 'Nụ cười nhẹ bên ly cà phê sữa đá trên ban công gỗ đầy nắng sớm ở Sài Gòn.',
    lead: 'Một buổi sáng không báo thức, chỉ có nắng sớm và mùi cà phê sữa đá.',
    story:
      'Đôi khi món quà dịu dàng nhất dành cho bản thân chỉ là kéo ghế ra ngoài ban công lúc bảy giờ sáng. Bên dưới phố đã bắt đầu rộn ràng tiếng xe, còn trên góc nhỏ xanh mướt này thời gian trôi chậm hẳn lại.',
    detail:
      'Giữ bức ảnh này để nhắc mình luôn chừa một khoảng thở nhỏ trước khi bắt đầu một tuần bận rộn.',
    quote: 'Hạnh phúc đôi khi chỉ nằm trong mười lăm phút yên ả đầu ngày.',
    notes: [
      [
        'Ánh sáng',
        'Nắng nghiêng qua tán lá dương xỉ lúc bảy giờ sáng.',
        'Khoảnh khắc',
        'Ánh sáng tự nhiên xuyên qua song cửa gỗ tạo nên những mảng bóng rất êm trên bàn.',
        'Cảm nhận',
        'Không cần chỉnh màu cầu kỳ, sắc xanh của chậu cây và màu nâu gỗ đã đủ ấm áp.',
      ],
      [
        'Mùi vị',
        'Ly cà phê sữa đá đầu tiên sau một tuần ngủ muộn.',
        'Góc quen',
        'Chiếc ly gốm men mộc mua trong chuyến đi ngắn cuối năm ngoái vẫn là chiếc ly dùng mỗi sáng.',
        'Thói quen',
        'Uống chậm, hít thở sâu, chưa vội mở tin nhắn công việc.',
      ],
      [
        'Nhắn nhủ',
        'Đừng quên dành thời gian lắng nghe chính mình.',
        'Lưu lại',
        'Mỗi tháng đều nên tự chụp ít nhất một tấm ảnh bình dị như thế này.',
        'Ngày sau',
        'Khi nhìn lại, mình sẽ nhớ nụ cười rất nhẹ của tuổi trẻ hôm ấy.',
      ],
    ],
    gallery: [
      {
        src: IMAGES.soloMorning,
        caption: '07:15 / Cà phê sáng trên ban công gỗ Sài Gòn',
        alt: 'Chân dung buổi sáng bên ly cà phê đá.',
      },
      {
        src: IMAGES.soloQuiet,
        caption: 'Chiều cùng tháng / Ra biển nghe sóng vỗ cho lòng nhẹ lại',
        alt: 'Ngồi trên ghềnh đá nhìn hoàng hôn xuống biển.',
      },
    ],
  },
  {
    id: 'da-lat',
    storyNo: 3,
    ownerId: 'member-b',
    shareMode: 'linked',
    allowedMembers: [],
    allowPhotoReuse: true,
    title: 'Đà Lạt',
    category: 'couple',
    categoryLabel: 'Cặp đôi',
    year: 2026,
    date: '2026-01-22',
    location: 'Đồi thông, Đà Lạt',
    people: 'An (A) & Bình (B)',
    mood: 'Ấm áp, sương sớm',
    surface: '#1039a5',
    color: '#e6ff7a',
    cover: IMAGES.coupleDalat,
    alt: 'Hai đứa nắm tay nhau đi bộ trên con đường rừng thông ngập sương sớm ở Đà Lạt.',
    lead: 'Chuyến đi săn sương sớm và tiếng cười vang giữa rừng thông.',
    story:
      'Tụi mình dậy từ năm giờ sáng, khoác hai chiếc áo len dày nhất rồi chạy xe men theo con dốc nhỏ lên đồi. Khi những tia nắng đầu tiên xuyên qua màn sương trắng, không ai muốn vội vàng nữa — chỉ nắm tay nhau đi bộ thật chậm.',
    detail:
      'Mũi hơi lạnh, giày dính chút đất đỏ, nhưng đây lại là buổi sáng mà hai đứa cười nhiều nhất trong cả năm.',
    quote: 'Đi đâu cũng được, miễn là bước cùng nhịp với người thương.',
    notes: [
      [
        'Thời tiết',
        'Sương phủ kín lối đi trước khi mặt trời lên.',
        'Nhiệt độ',
        'Trời khoảng mười ba độ, thở ra khói trắng nhẹ giữa rặng thông cao vút.',
        'Chuẩn bị',
        'Áo len cổ lọ và một bình trà nóng mang theo trong balo.',
      ],
      [
        'Đường đi',
        'Lối mòn vắng người ở rìa đồi.',
        'Lý do chọn',
        'Tránh xa những điểm chụp đông đúc để hai đứa thực sự có không gian riêng.',
        'Kỷ niệm',
        'Vừa đi vừa kể lại những dự định nhỏ cho năm mới.',
      ],
      [
        'Dư âm',
        'Trở về thành phố vẫn nhớ mãi mùi nhựa thông.',
        'Món quà',
        'Cả bộ ảnh mộc không dàn dựng, tự nhiên như đúng cách tụi mình bên nhau.',
        'Hẹn ước',
        'Mùa đông năm sau sẽ lại quay về đúng con dốc này.',
      ],
    ],
    gallery: [
      {
        src: IMAGES.coupleDalat,
        caption: '06:20 / Nắm tay đi giữa rừng thông ngập nắng sớm',
        alt: 'Cặp đôi đi dạo trong rừng thông Đà Lạt.',
      },
      {
        src: IMAGES.coupleAnniv,
        caption: 'Tối hôm ấy / Cụng ly trà ấm trên sân thượng nhìn đèn thành phố',
        alt: 'Cặp đôi cười rạng rỡ dưới ánh đèn vàng.',
      },
    ],
  },
  {
    id: 'com-nha',
    storyNo: 4,
    ownerId: 'member-c',
    shareMode: 'linked',
    allowedMembers: [],
    allowPhotoReuse: true,
    title: 'Cơm nhà',
    category: 'family',
    categoryLabel: 'Gia đình',
    year: 2025,
    date: '2025-11-08',
    location: 'Nhà ông bà, Hà Nội',
    people: 'Cả nhà (A, C)',
    mood: 'Sum vầy, rộn ràng',
    surface: '#ffda36',
    color: '#14110f',
    cover: IMAGES.familyDinner,
    alt: 'Cả gia đình nhiều thế hệ quây quần bên mâm cơm nóng hổi, cười nói rộn ràng dưới ánh đèn vàng.',
    lead: 'Ánh đèn vàng ấm áp và mâm cơm đủ mặt ba thế hệ.',
    story:
      'Chẳng cần dịp lễ lớn, chỉ một tối cuối tuần cả nhà kéo nhau về ăn cơm cùng ông bà là căn bếp nhỏ lại đầy ắp tiếng cười. Đĩa rau muống xào tỏi, nồi cá kho đất còn bốc khói nghi ngút và câu chuyện nối tiếp không dứt.',
    detail:
      'Mỗi khi đi xa, bức ảnh này luôn là tấm hình đầu tiên mình mở ra xem để nhớ cảm giác được trở về nhà.',
    quote: 'Bữa cơm ngon nhất đời là bữa cơm có đủ tiếng cười của cả nhà.',
    notes: [
      [
        'Món ngon',
        'Nồi cá kho đất của bà và đĩa rau xào thơm nức.',
        'Bí quyết',
        'Mọi món đều giản dị nhưng nấu từ sáng bằng tất cả sự tỉ mỉ quen thuộc.',
        'Yêu thích',
        'Mấy đứa nhỏ lúc nào cũng giành ngồi sát cạnh ông nội.',
      ],
      [
        'Ánh đèn',
        'Ngọn đèn vàng treo giữa bàn ăn gỗ cũ.',
        'Không khí',
        'Chiếc bàn gỗ đã gắn bó với gia đình gần hai mươi năm, lưu lại bao nhiêu câu chuyện.',
        'Chi tiết',
        'Làn hơi nóng bay lên đúng lúc cả nhà cùng bật cười.',
      ],
      [
        'Ý nghĩa',
        'Giữ lại những gương mặt rạng rỡ khi thời gian trôi nhanh.',
        'Mong ước',
        'Mỗi năm đều in thêm một tấm ảnh đại gia đình treo lên bức tường phòng khách.',
        'Lời chúc',
        'Mong ông bà và ba mẹ luôn mạnh khỏe, bình an bên con cháu.',
      ],
    ],
    gallery: [
      {
        src: IMAGES.familyDinner,
        caption: '19:10 / Bữa tối cuối tuần đông đủ ba thế hệ',
        alt: 'Gia đình sum họp bên mâm cơm nóng.',
      },
      {
        src: IMAGES.familyTet,
        caption: 'Chiều giáp Tết / Cả nhà cùng nhau cắm cành đào hồng',
        alt: 'Gia đình vui vẻ cắm hoa đào ngày Tết.',
      },
    ],
  },
  {
    id: 'chieu-bien',
    storyNo: 2,
    ownerId: 'member-a',
    shareMode: 'private',
    allowedMembers: [],
    allowPhotoReuse: false,
    title: 'Chiều biển',
    category: 'solo',
    categoryLabel: 'Bản thân',
    year: 2025,
    date: '2025-09-02',
    location: 'Vịnh Hạ Long',
    people: 'An (A)',
    mood: 'Tự do, lắng đọng',
    surface: '#f6f3eb',
    color: '#161614',
    cover: IMAGES.soloQuiet,
    alt: 'Ngồi lặng lẽ trên ghềnh đá ngắm mặt biển phẳng lặng dưới ánh hoàng hôn vàng rực.',
    lead: 'Chiều lặng gió bên biển xanh, để mọi bộn bề trôi theo sóng.',
    story:
      'Một chuyến đi ngắn chỉ có chiếc balo gọn nhẹ và vài bản nhạc yêu thích. Ngồi trên mỏm đá mát rượi nhìn mặt trời hạ xuống sau những dãy núi đá xa xa, tự nhiên thấy mọi lo âu trước đó nhỏ bé đến lạ.',
    detail:
      'Gió biển thổi tung mái tóc, chẳng cần tạo dáng, chỉ cần ngồi yên và ghi nhớ cảm giác bình thản ấy.',
    quote: 'Giữa biển trời rộng lớn, tâm trí tự biết cách buông nhẹ.',
    notes: [
      [
        'Hoàng hôn',
        'Mặt trời chuyển từ vàng rực sang ánh hồng nhạt.',
        'Khoảng lặng',
        'Suốt ba mươi phút không nhìn điện thoại, chỉ nghe tiếng sóng vỗ vào chân đá.',
        'Màu sắc',
        'Sắc xanh lam của biển hòa cùng ánh vàng phản chiếu trên mặt nước.',
      ],
      [
        'Hành trang',
        'Chỉ một chiếc máy ảnh nhỏ và cuốn sổ tay.',
        'Ghi chép',
        'Viết lại ba điều bản thân tự hào nhất trong năm và ba điều muốn thử.',
        'Tự do',
        'Học cách tận hưởng sự một mình mà không thấy cô đơn.',
      ],
      [
        'Mang về',
        'Một trái tim nhẹ nhõm hơn để quay lại nhịp sống thường ngày.',
        'Nhắc nhở',
        'Khi thấy mệt mỏi quá, hãy tự cho mình một buổi chiều gần với thiên nhiên.',
        'Cảm xúc',
        'Bình yên luôn bắt đầu từ bên trong.',
      ],
    ],
    gallery: [
      {
        src: IMAGES.soloQuiet,
        caption: '17:40 / Ngồi trên ghềnh đá nhìn nắng tan trên mặt biển',
        alt: 'Chân dung từ phía sau bên bờ biển hoàng hôn.',
      },
      {
        src: IMAGES.soloMorning,
        caption: 'Buổi sáng trở về / Lại bắt đầu ngày mới thật dịu dàng',
        alt: 'Cà phê sáng trên ban công.',
      },
    ],
  },
  {
    id: 'hai-nam',
    storyNo: 5,
    ownerId: 'member-a',
    shareMode: 'linked',
    allowedMembers: [],
    allowPhotoReuse: true,
    title: 'Hai năm',
    category: 'couple',
    categoryLabel: 'Cặp đôi',
    year: 2025,
    date: '2025-12-06',
    location: 'Sân thượng, TP. HCM',
    people: 'An (A) & Bình (B)',
    mood: 'Rạng rỡ, thân thương',
    surface: '#ffd2e2',
    color: '#7d112a',
    cover: IMAGES.coupleAnniv,
    alt: 'Hai đứa ôm vai nhau cười rạng rỡ dưới ánh đèn dây vàng trên sân thượng lúc chạng vạng.',
    lead: 'Đánh dấu hai năm đồng hành bằng một buổi tối thật giản dị.',
    story:
      'Không nhà hàng sang trọng, hai đứa chọn quán sân thượng quen thuộc nhìn xuống con đường bắt đầu lên đèn. Vẫn là hai ly trà ấm, chiếc áo linen nhăn nhẹ, nhưng câu chuyện thì dài hơn hồi mới quen gấp nhiều lần.',
    detail:
      'Hai năm không quá dài, nhưng đủ để hiểu rằng người khiến mình cười thoải mái nhất luôn ở ngay bên cạnh.',
    quote: 'Cảm ơn vì đã luôn lắng nghe cả những điều mình chưa kịp nói.',
    notes: [
      [
        'Địa điểm',
        'Quán nhỏ trên sân thượng lộng gió lúc sáu giờ tối.',
        'Kỷ niệm cũ',
        'Cũng đúng chỗ ngồi này, lần đầu gặp nhau hai đứa còn ngại ngùng mãi.',
        'Hiện tại',
        'Bây giờ chỉ cần nhìn mắt nhau là đã bật cười rồi.',
      ],
      [
        'Ánh đèn',
        'Dây đèn vàng lấp lánh hòa cùng ánh xe phía dưới.',
        'Trang phục',
        'Đồ linen nhẹ nhàng, thoải mái để cả buổi tối không bị gò bó.',
        'Bài học',
        'Quan trọng nhất không phải là buổi hẹn hoàn hảo, mà là sự chân thành.',
      ],
      [
        'Tiếp theo',
        'Viết tiếp những chương mới thật bình an.',
        'Kế hoạch',
        'Mỗi năm sẽ chụp lại một tấm ảnh giống hệt tư thế này để ghép thành bộ sưu tập.',
        'Lời nhắn',
        'Mong tụi mình vẫn luôn nhìn nhau với ánh mắt ấm áp như hôm nay.',
      ],
    ],
    gallery: [
      {
        src: IMAGES.coupleAnniv,
        caption: '18:30 / Kỷ niệm hai năm dưới dãy đèn vàng',
        alt: 'Cặp đôi ôm nhau cười trên sân thượng.',
      },
      {
        src: IMAGES.coupleDalat,
        caption: 'Chuyến đi tiếp theo / Hẹn nhau trên đồi thông Đà Lạt',
        alt: 'Cặp đôi đi dạo trong rừng thông.',
      },
    ],
  },
  {
    id: 'tet-ve',
    storyNo: 6,
    ownerId: 'member-a',
    shareMode: 'linked',
    allowedMembers: [],
    allowPhotoReuse: true,
    title: 'Tết về',
    category: 'family',
    categoryLabel: 'Gia đình',
    year: 2026,
    date: '2026-02-10',
    location: 'Phòng khách, Hà Nội',
    people: 'Cả nhà (A, C)',
    mood: 'Ấm cúng, tươi vui',
    surface: '#114b3c',
    color: '#fff0a3',
    cover: IMAGES.familyTet,
    alt: 'Gia đình nhỏ cùng nhau cắm bình hoa đào hồng thắm cạnh khung cửa sổ ngập nắng chiều cuối năm.',
    lead: 'Cành đào hồng thắm và tiếng cười giòn tan báo hiệu mùa xuân tới.',
    story:
      'Ngày hai mươi bảy Tết, cả nhà cùng nhau dọn dẹp phòng khách và chọn một bình đào bích vừa chớm nụ. Bé con hí hửng đưa từng cành hoa nhỏ cho ba mẹ cắm vào bình gốm, ánh nắng cuối năm chiếu xiên qua ô cửa sổ trắng.',
    detail:
      'Tết chẳng ở đâu xa — Tết bắt đầu từ lúc cả nhà xúm xít bên nhau chăm chút cho ngôi nhà nhỏ.',
    quote: 'Nhà là nơi mùa xuân luôn đến sớm hơn một chút.',
    notes: [
      [
        'Hoa đào',
        'Bình gốm mộc đặt cạnh chiếc bàn gỗ thân thuộc.',
        'Khoảnh khắc',
        'Bé con cười tít mắt khi được giao nhiệm vụ giữ cành đào đẹp nhất.',
        'Màu sắc',
        'Sắc hồng của hoa nổi bật giữa ánh nắng chiều nhẹ dịu.',
      ],
      [
        'Không khí',
        'Khắp nhà thoang thoảng mùi trà sen và hương trầm ấm.',
        'Truyền thống',
        'Mỗi năm nhà mình đều tự tay cắm hoa thay vì mua sẵn bình đã bày.',
        'Đáng nhớ',
        'Cả nhà chụp chung cả chục tấm ảnh nhưng tấm cười tự nhiên nhất vẫn là đẹp nhất.',
      ],
      [
        'Ước nguyện',
        'Một năm mới nhiều sức khỏe và thật nhiều chuyến đi chung.',
        'Gửi con',
        'Sau này lớn lên, mong con luôn nhớ về những buổi chiều cắm hoa ấm áp thế này.',
        'Gia đình',
        'Đoàn viên là điều quý giá nhất trên đời.',
      ],
    ],
    gallery: [
      {
        src: IMAGES.familyTet,
        caption: '15:10 / Cả nhà cùng nhau cắm bình hoa đào đón Tết',
        alt: 'Gia đình nhỏ cắm hoa đào hồng.',
      },
      {
        src: IMAGES.familyDinner,
        caption: 'Đêm đoàn viên / Mâm cơm tất niên đầy ắp tiếng cười',
        alt: 'Cả gia đình bên mâm cơm sum vầy.',
      },
    ],
  },
  {
    id: 'cuoi-tuan',
    storyNo: 7,
    ownerId: 'member-d',
    shareMode: 'linked',
    allowedMembers: [],
    allowPhotoReuse: true,
    title: 'Cuối tuần',
    category: 'friends',
    categoryLabel: 'Bạn thân',
    year: 2026,
    date: '2026-03-22',
    location: 'Cà phê vỉa hè, Sài Gòn',
    people: 'An (A) & Dũng (D)',
    mood: 'Rộn rã, thoải mái',
    surface: '#1b4965',
    color: '#fff2a9',
    cover: IMAGES.friendsCafe,
    alt: 'Nhóm bạn thân cười đùa bên ly cà phê sữa đá ở quán vỉa hè đầy nắng chiều tại Sài Gòn.',
    lead: 'Chiều cuối tuần hẹn nhau ra góc quán quen, cười từ chuyện cũ tới dự định mới.',
    story:
      'Chẳng cần lên kế hoạch cầu kỳ, chỉ một tin nhắn lúc hai giờ chiều là cả nhóm đã ngồi đầy quanh chiếc bàn nhựa thấp dưới tán cây. Ly cà phê đá tan gần hết mà câu chuyện vẫn chưa có dấu hiệu dừng lại.',
    detail:
      'Có những người bạn không cần gặp mỗi ngày, nhưng cứ ngồi xuống cạnh nhau là mọi mệt mỏi trong tuần tự nhiên bay biến.',
    quote: 'Tuổi trẻ đẹp nhất là có một nhóm bạn luôn sẵn sàng nghe mình kể chuyện không đầu không cuối.',
    notes: [
      [
        'Chỗ quen',
        'Chiếc bàn nhựa góc ngã tư rợp bóng me.',
        'Khung giờ',
        'Bốn giờ chiều khi nắng dịu xuống và gió bắt đầu thổi dọc con hẻm nhỏ.',
        'Thức uống',
        'Vẫn trung thành với cà phê sữa đá và trà tắc giải nhiệt.',
      ],
      [
        'Câu chuyện',
        'Ôn lại những chuyến đi vụng về hồi còn đi học.',
        'Tiếng cười',
        'Cả bàn bật cười cùng lúc ngay khi người chụp chưa kịp đếm tới ba.',
        'Chất liệu',
        'Màu ảnh mộc giữ nguyên sắc nắng vàng chiếu xiên qua tán lá.',
      ],
      [
        'Hẹn tiếp',
        'Cuối năm nay làm một chuyến đi ngắn cả nhóm.',
        'Lưu giữ',
        'Chỉ những người đã liên kết trong ngăn Bạn thân mới nhìn thấy câu chuyện này.',
        'Tình bạn',
        'Cảm ơn vì luôn ở đây qua từng cột mốc lớn nhỏ.',
      ],
    ],
    gallery: [
      {
        src: IMAGES.friendsCafe,
        caption: '16:25 / Cà phê vỉa hè cuối tuần cùng hội bạn thân',
        alt: 'Bạn thân cười vui tại quán cà phê vỉa hè Sài Gòn.',
      },
    ],
  },
]

const seedGuestbook = [
  {
    id: 'gb-1',
    sender: 'Mẹ',
    relation: 'Gia đình',
    message:
      'Nhìn lại những tấm ảnh cơm nhà và bình đào Tết thấy ấm lòng quá. Mong các con luôn giữ gìn những khoảnh khắc giản dị như thế này.',
    stamp: 1,
    dateLabel: '14/02/2026',
    createdAt: Date.now() - 86400000 * 12,
  },
  {
    id: 'gb-2',
    sender: 'Minh',
    relation: 'Người thương',
    message:
      'Cảm ơn em đã gom tất cả ảnh của hai đứa vào một cuốn sổ thật đẹp. Hẹn mùa đông năm nay lại lên Đà Lạt săn sương nhé!',
    stamp: 0,
    dateLabel: '25/01/2026',
    createdAt: Date.now() - 86400000 * 24,
  },
  {
    id: 'gb-3',
    sender: 'Bản thân',
    relation: 'Gửi tương lai',
    message:
      'Dù cuộc sống có bận rộn đến đâu, nhớ luôn dành thời gian uống cà phê sáng, ngắm biển và ăn cơm cùng gia đình.',
    stamp: 3,
    dateLabel: '01/01/2026',
    createdAt: Date.now() - 86400000 * 40,
  },
]

// Các tấm ảnh nhanh cho xấp ảnh "Khoảnh khắc nhỏ" trên trang chủ.
const quickCards = [
  [IMAGES.soloMorning, 'Cà phê ban công sáng', 'Nắng sớm dịu dàng qua tán lá xanh trên góc ban công quen thuộc.'],
  [IMAGES.coupleAnniv, 'Đèn vàng sân thượng', 'Nụ cười ấm áp trong buổi tối kỷ niệm hai năm đồng hành.'],
  [IMAGES.familyDinner, 'Mâm cơm ba thế hệ', 'Khoảnh khắc bình dị nhưng quý giá nhất mỗi dịp cuối tuần.'],
  [IMAGES.friendsCafe, 'Cà phê cùng bạn thân', 'Chiều cuối tuần rộn rã tiếng cười ở góc quán vỉa hè quen thuộc.'],
]
