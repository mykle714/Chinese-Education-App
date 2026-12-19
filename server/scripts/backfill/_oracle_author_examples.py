import json

answers = {}

def simple(pid, sents):
    answers[pid] = sents

# 1 情意
simple("77ad3ee01ce05a7f", [
    {"foreignText":"他的信里充满了情意。","english":"His letter was full of affection.","translatedVocab":"affection","targetPos":"noun"},
    {"foreignText":"这份礼物虽然不贵重，但情意很深。","english":"Although this gift isn't expensive, the affection behind it runs deep.","translatedVocab":"affection","targetPos":"noun"},
    {"foreignText":"你就收下这点情意吧。","english":"Please just accept this token of affection.","translatedVocab":"affection","targetPos":"noun"},
])

# 2 情书
simple("8fe73450c48f44d2", [
    {"foreignText":"他写了一封情书给她。","english":"He wrote her a love letter.","translatedVocab":"love letter","targetPos":"noun"},
    {"foreignText":"那本旧日记里夹着一封情书。","english":"An old love letter was tucked inside that diary.","translatedVocab":"love letter","targetPos":"noun"},
    {"foreignText":"你收到过情书吗？","english":"Have you ever received a love letter?","translatedVocab":"love letter","targetPos":"noun"},
])

# 3 情理
simple("a1fc350db5d283ef", [
    {"foreignText":"他这样做，不合情理。","english":"What he did doesn't make sense.","translatedVocab":"make sense","targetPos":"noun"},
    {"foreignText":"你说的话很有情理。","english":"What you said is quite reasonable.","translatedVocab":"reasonable","targetPos":"noun"},
    {"foreignText":"老师耐心地跟他讲情理。","english":"The teacher patiently reasoned with him.","translatedVocab":"reasoned","targetPos":"noun"},
])

# 4 情网
simple("fbe61111b33945aa", [
    {"foreignText":"他不知不觉地落入了情网。","english":"Without realizing it, he fell into the snare of love.","translatedVocab":"snare of love","targetPos":"noun"},
    {"foreignText":"她早就陷入了情网，无法自拔。","english":"She had long since fallen into the snare of love and couldn't escape.","translatedVocab":"snare of love","targetPos":"noun"},
    {"foreignText":"两人在旅行中坠入了情网。","english":"The two of them fell into the snare of love during the trip.","translatedVocab":"snare of love","targetPos":"noun"},
])

# 5 情义
simple("6980c7b8ee5686e1", [
    {"foreignText":"他们之间的情义比金钱更重要。","english":"The comradeship between them matters more than money.","translatedVocab":"comradeship","targetPos":"noun"},
    {"foreignText":"老朋友之间讲究情义。","english":"Old friends place great value on loyalty.","translatedVocab":"loyalty","targetPos":"noun"},
    {"foreignText":"他为了情义，放弃了这笔生意。","english":"For the sake of loyalty, he gave up this deal.","translatedVocab":"loyalty","targetPos":"noun"},
])

# 6 情色 multi-sense
simple("447a5ca210cd1fc4", [
    {"foreignText":"这部电影充满了情色画面，被列为限制级。","english":"This movie is full of erotic scenes, and was rated for restricted audiences.","translatedVocab":"erotic","sense":"erotic / sexually suggestive","targetPos":"noun"},
    {"foreignText":"使者观其情色，便知他心中有诈。","english":"The envoy observed his facial expression and knew right away that he was lying.","translatedVocab":"facial expression","sense":"facial expression","targetPos":"noun"},
    {"foreignText":"情色文学在文学史上一直存在争议。","english":"Erotic literature has always been controversial in literary history.","translatedVocab":"Erotic","sense":"erotic / sexually suggestive","targetPos":"noun"},
])

# 7 情变
simple("53fc33da4f99a2d0", [
    {"foreignText":"她因为一场情变而心灰意冷。","english":"She became disheartened because of a breakup.","translatedVocab":"breakup","targetPos":"noun"},
    {"foreignText":"这场情变让两个家庭都很尴尬。","english":"This breakup embarrassed both families.","translatedVocab":"breakup","targetPos":"noun"},
    {"foreignText":"听说他们最近有情变？","english":"I heard they recently had a breakup?","translatedVocab":"breakup","targetPos":"noun"},
])

# 8 情面
simple("e0fc0efa7f3d9a81", [
    {"foreignText":"他做事从不讲情面。","english":"He never shows consideration for others' feelings when he handles things.","translatedVocab":"consideration","targetPos":"noun"},
    {"foreignText":"看在老朋友的情面上，你就帮帮他吧。","english":"For the sake of an old friend's feelings, please help him.","translatedVocab":"feelings","targetPos":"noun"},
    {"foreignText":"经理毫不留情面地批评了他。","english":"The manager criticized him without showing any consideration.","translatedVocab":"consideration","targetPos":"noun"},
])

# 9 情愿
simple("37cb7cdcf7155254", [
    {"foreignText":"我情愿走路，也不想挤公交车。","english":"I would rather walk than squeeze onto the bus.","translatedVocab":"would rather","targetPos":"verb"},
    {"foreignText":"她情愿一个人住，也不愿意跟父母同住。","english":"She would rather live alone than live with her parents.","translatedVocab":"would rather","targetPos":"verb"},
    {"foreignText":"你是真心情愿这么做的吗？","english":"Are you truly willing to do this?","translatedVocab":"willing","targetPos":"verb"},
])

# 10 想念
simple("cc2346ec04dd1ebd", [
    {"foreignText":"我很想念家乡的味道。","english":"I miss the taste of my hometown very much.","translatedVocab":"miss","targetPos":"verb"},
    {"foreignText":"出国以后，她常常想念父母。","english":"After going abroad, she often misses her parents.","translatedVocab":"misses","targetPos":"verb"},
    {"foreignText":"你想念我吗？","english":"Do you miss me?","translatedVocab":"miss","targetPos":"verb"},
])

# 11 意 multi-sense
simple("aa83bad506c615d5", [
    {"foreignText":"他的话中另有深意。","english":"His words carried a deeper meaning.","translatedVocab":"meaning","sense":"meaning, idea","targetPos":"noun"},
    {"foreignText":"我这么做全是好意。","english":"Everything I did was out of good intentions.","translatedVocab":"intentions","sense":"intention, wish","targetPos":"noun"},
    {"foreignText":"中意贸易近年来发展迅速。","english":"China-Italy trade has developed rapidly in recent years.","translatedVocab":"Italy","sense":"Italy (abbr.)","targetPos":"noun"},
])

# 12 意中
simple("22d32bfbac6f5adf", [
    {"foreignText":"事情的发展完全在意中。","english":"The way things developed was entirely as expected.","translatedVocab":"as expected","targetPos":"adjective"},
    {"foreignText":"他选的路，正是我意中的方向。","english":"The path he chose was exactly the direction I had wished for.","translatedVocab":"wished for","targetPos":"adjective"},
    {"foreignText":"一切都在意中，没有任何惊讶。","english":"Everything was as expected, without any surprise.","translatedVocab":"as expected","targetPos":"adjective"},
])

# 13 意中事
simple("952389e65bf4fbe3", [
    {"foreignText":"找到理想的工作是他的意中事。","english":"Finding an ideal job was the thing he'd long hoped for.","translatedVocab":"the thing he'd long hoped for","targetPos":"noun"},
    {"foreignText":"结婚生子本是他们的意中事，如今却一再拖延。","english":"Getting married and having children was something they had long hoped for, yet it keeps getting delayed.","translatedVocab":"something they had long hoped for","targetPos":"noun"},
    {"foreignText":"能重返家乡，是他多年的意中事。","english":"Being able to return to his hometown was something he had long hoped for.","translatedVocab":"something he had long hoped for","targetPos":"noun"},
])

# 14 意中人
simple("4787e7e4e9ed3490", [
    {"foreignText":"她终于找到了自己的意中人。","english":"She finally found her sweetheart.","translatedVocab":"sweetheart","targetPos":"noun"},
    {"foreignText":"你心里的意中人是谁？","english":"Who is the sweetheart in your heart?","translatedVocab":"sweetheart","targetPos":"noun"},
    {"foreignText":"他把她当作自己的意中人。","english":"He regarded her as his sweetheart.","translatedVocab":"sweetheart","targetPos":"noun"},
])

# 15 意外 multi-sense
simple("716ede5b8fc0beb1", [
    {"foreignText":"这个消息真是太意外了。","english":"This news was truly unexpected.","translatedVocab":"unexpected","sense":"unexpected","targetPos":"adjective"},
    {"foreignText":"昨晚路上发生了一起意外。","english":"An accident happened on the road last night.","translatedVocab":"accident","sense":"accident, mishap","targetPos":"noun"},
    {"foreignText":"除非有意外，我们明天准时出发。","english":"Unless something unexpected happens, we'll leave on time tomorrow.","translatedVocab":"something unexpected","sense":"unexpected","targetPos":"noun"},
])

# 16 意大利
simple("2856c4fc8ad81e85", [
    {"foreignText":"我明年打算去意大利旅行。","english":"I plan to travel to Italy next year.","translatedVocab":"Italy","targetPos":"noun"},
    {"foreignText":"意大利以美食和艺术闻名。","english":"Italy is famous for its food and art.","translatedVocab":"Italy","targetPos":"noun"},
    {"foreignText":"他是从意大利来的留学生。","english":"He is an international student from Italy.","translatedVocab":"Italy","targetPos":"noun"},
])

# 17 意大利人
simple("0e2cda6e2ae080aa", [
    {"foreignText":"他是一个地道的意大利人。","english":"He is a genuine Italian.","translatedVocab":"Italian","targetPos":"noun"},
    {"foreignText":"那家餐厅的老板是意大利人。","english":"The owner of that restaurant is Italian.","translatedVocab":"Italian","targetPos":"noun"},
    {"foreignText":"意大利人一般几点吃晚饭？","english":"What time do Italians usually eat dinner?","translatedVocab":"Italians","targetPos":"noun"},
])

# 18 意大利语
simple("ab5c49fee4af41b2", [
    {"foreignText":"她在大学里学了三年意大利语。","english":"She studied Italian for three years in college.","translatedVocab":"Italian","targetPos":"noun"},
    {"foreignText":"你会说意大利语吗？","english":"Can you speak Italian?","translatedVocab":"Italian","targetPos":"noun"},
    {"foreignText":"这首歌的歌词是用意大利语写的。","english":"The lyrics of this song are written in Italian.","translatedVocab":"Italian","targetPos":"noun"},
])

# 19 意大利面
simple("4eab6d1f4ed36ab4", [
    {"foreignText":"我今晚想做意大利面。","english":"I want to make pasta tonight.","translatedVocab":"pasta","targetPos":"noun"},
    {"foreignText":"这家店的意大利面很好吃。","english":"The pasta at this restaurant is delicious.","translatedVocab":"pasta","targetPos":"noun"},
    {"foreignText":"你喜欢吃番茄味的意大利面吗？","english":"Do you like eating tomato-flavored pasta?","translatedVocab":"pasta","targetPos":"noun"},
])

# 20 意式
simple("db41a357d13c2563", [
    {"foreignText":"这是一家意式咖啡馆。","english":"This is an Italian-style café.","translatedVocab":"Italian-style","targetPos":"noun"},
    {"foreignText":"我们今晚吃意式料理吧。","english":"Let's eat Italian-style cuisine tonight.","translatedVocab":"Italian-style","targetPos":"noun"},
    {"foreignText":"这套家具是意式设计。","english":"This set of furniture is of Italian-style design.","translatedVocab":"Italian-style","targetPos":"noun"},
])

# 21 意会
simple("801ac5d6696831ff", [
    {"foreignText":"有些道理只能意会，不能言传。","english":"Some truths can only be grasped intuitively, not put into words.","translatedVocab":"grasped intuitively","targetPos":"verb"},
    {"foreignText":"他一个眼神，我就意会了他的意思。","english":"With just one look from him, I intuitively grasped what he meant.","translatedVocab":"intuitively grasped","targetPos":"verb"},
    {"foreignText":"这种感觉很难解释，只能靠意会。","english":"This feeling is hard to explain — you can only grasp it intuitively.","translatedVocab":"grasp it intuitively","targetPos":"verb"},
])

# 22 意乐
simple("3000f0b571fb78e7", [
    {"foreignText":"他脸上洋溢着意乐之情。","english":"His face was brimming with joy.","translatedVocab":"joy","targetPos":"noun"},
    {"foreignText":"修行者应常怀意乐之心。","english":"Practitioners should always hold a heart of joy.","translatedVocab":"joy","targetPos":"noun"},
    {"foreignText":"这份意乐，难以用言语形容。","english":"This joy is hard to describe in words.","translatedVocab":"joy","targetPos":"noun"},
])

# 23 意气用事
simple("3ce09e7d4ccab939", [
    {"foreignText":"你别意气用事，冷静想想再决定。","english":"Don't act on impulse — think calmly before you decide.","translatedVocab":"act on impulse","targetPos":"verb"},
    {"foreignText":"他一时意气用事，辞掉了工作。","english":"He impulsively quit his job.","translatedVocab":"impulsively","targetPos":"verb"},
    {"foreignText":"做重大决定时，千万不要意气用事。","english":"When making major decisions, never act on impulse.","translatedVocab":"act on impulse","targetPos":"verb"},
])

# 24 意气风发
simple("8be0292329e85f0b", [
    {"foreignText":"毕业典礼上，学生们个个意气风发。","english":"At the graduation ceremony, the students were all high-spirited.","translatedVocab":"high-spirited","targetPos":"adjective"},
    {"foreignText":"他年轻时意气风发，如今却沉默寡言。","english":"In his youth he was high-spirited, but now he's quiet and withdrawn.","translatedVocab":"high-spirited","targetPos":"adjective"},
    {"foreignText":"新一届领导班子意气风发地开始了工作。","english":"The new leadership team began their work in high spirits.","translatedVocab":"in high spirits","targetPos":"adjective"},
])

# 25 意义 multi-sense
simple("f0bcea8df9198198", [
    {"foreignText":"这个词在这里有特殊的意义。","english":"This word has a special meaning here.","translatedVocab":"meaning","sense":"meaning, sense","targetPos":"noun"},
    {"foreignText":"这次会议对公司未来意义重大。","english":"This meeting is of great significance to the company's future.","translatedVocab":"significance","sense":"significance, importance","targetPos":"noun"},
    {"foreignText":"人生的意义是什么？","english":"What is the meaning of life?","translatedVocab":"meaning","sense":"meaning, sense","targetPos":"noun"},
])

# 26 意义变化
simple("aa4fc8f0356eaaa0", [
    {"foreignText":"这个词经历了明显的意义变化。","english":"This word has undergone a clear change of meaning.","translatedVocab":"change of meaning","targetPos":"noun"},
    {"foreignText":"语言学家研究词语的意义变化。","english":"Linguists study the change of meaning in words.","translatedVocab":"change of meaning","targetPos":"noun"},
    {"foreignText":"随着时代发展，很多词都发生了意义变化。","english":"As times have changed, many words have undergone a change of meaning.","translatedVocab":"a change of meaning","targetPos":"noun"},
])

# 27 意见
simple("d05072f563e0f1de", [
    {"foreignText":"你对这个计划有什么意见？","english":"What's your opinion on this plan?","translatedVocab":"opinion","targetPos":"noun"},
    {"foreignText":"他对新规定很有意见。","english":"He has a lot of complaints about the new rule.","translatedVocab":"complaints","targetPos":"noun"},
    {"foreignText":"请大家提提意见。","english":"Please everyone offer some suggestions.","translatedVocab":"suggestions","targetPos":"noun"},
])

# 28 意见不合
simple("4778d6a7b9f3d194", [
    {"foreignText":"他们因为意见不合而吵了起来。","english":"They started arguing because they disagreed.","translatedVocab":"disagreed","targetPos":"verb"},
    {"foreignText":"团队内部的意见不合导致项目延误。","english":"Internal dissent within the team caused the project to be delayed.","translatedVocab":"dissent","targetPos":"noun"},
    {"foreignText":"夫妻俩常常意见不合。","english":"The couple often disagree.","translatedVocab":"disagree","targetPos":"verb"},
])

# 29 意面 multi-sense
simple("d33181556133b141", [
    {"foreignText":"我点了一份番茄意面。","english":"I ordered a tomato pasta.","translatedVocab":"pasta","sense":"pasta (abbr.)","targetPos":"noun"},
    {"foreignText":"这家茶餐厅的干烧意面很有名。","english":"This tea restaurant's dry-fried yi mein is famous.","translatedVocab":"yi mein","sense":"yi mein egg noodle (Tw)","targetPos":"noun"},
    {"foreignText":"意面要配什么酱汁比较好？","english":"What sauce goes best with pasta?","translatedVocab":"pasta","sense":"pasta (abbr.)","targetPos":"noun"},
])

# 30 爱 multi-sense
simple("305c08884a3e456d", [
    {"foreignText":"他对家人的爱很深。","english":"His love for his family runs deep.","translatedVocab":"love","sense":"to love","targetPos":"noun"},
    {"foreignText":"我爱吃辣的食物。","english":"I love eating spicy food.","translatedVocab":"love","sense":"to like, be fond of","targetPos":"verb"},
    {"foreignText":"这台机器一到夏天就爱出故障。","english":"This machine tends to break down once summer arrives.","translatedVocab":"tends to","sense":"to tend to (do)","targetPos":"verb"},
])

# 31 爱好 multi-sense
simple("11c7949cf2699b85", [
    {"foreignText":"我的爱好是画画。","english":"My hobby is painting.","translatedVocab":"hobby","sense":"hobby, interest","targetPos":"noun"},
    {"foreignText":"他从小就爱好音乐。","english":"He has been keen on music since childhood.","translatedVocab":"keen on","sense":"to be keen on","targetPos":"verb"},
    {"foreignText":"你有什么特别的爱好吗？","english":"Do you have any special hobbies?","translatedVocab":"hobbies","sense":"hobby, interest","targetPos":"noun"},
])

# 32 感冒 multi-sense
simple("a063fe758387f518", [
    {"foreignText":"他得了感冒，请了三天假。","english":"He caught a cold and took three days off.","translatedVocab":"a cold","sense":"common cold","targetPos":"noun"},
    {"foreignText":"我对这种无聊的应酬不感冒。","english":"I'm not interested in this kind of boring socializing.","translatedVocab":"not interested","sense":"to be interested in (coll.)","targetPos":"verb"},
    {"foreignText":"换季的时候很容易感冒。","english":"It's easy to catch a cold when the seasons change.","translatedVocab":"catch a cold","sense":"common cold","targetPos":"verb"},
])

# 33 感到
simple("322e2316536b889d", [
    {"foreignText":"听到这个消息，她感到非常震惊。","english":"Upon hearing this news, she felt extremely shocked.","translatedVocab":"felt","targetPos":"verb"},
    {"foreignText":"我感到有点累了。","english":"I feel a bit tired.","translatedVocab":"feel","targetPos":"verb"},
    {"foreignText":"你为什么感到不安？","english":"Why do you feel uneasy?","translatedVocab":"feel","targetPos":"verb"},
])

# 34 感谢 multi-sense
simple("0cabbff7f02d263a", [
    {"foreignText":"我要感谢大家的帮助。","english":"I want to thank everyone for their help.","translatedVocab":"thank","sense":"to thank, express thanks","targetPos":"verb"},
    {"foreignText":"他心里充满了感谢。","english":"His heart was filled with gratitude.","translatedVocab":"gratitude","sense":"gratitude, grateful","targetPos":"noun"},
    {"foreignText":"感谢你一直以来的支持。","english":"Thank you for your support all along.","translatedVocab":"Thank","sense":"to thank, express thanks","targetPos":"verb"},
])

# 35 慢
simple("c977262b8e9f2e84", [
    {"foreignText":"你的动作太慢了。","english":"Your movements are too slow.","translatedVocab":"slow","targetPos":"adjective"},
    {"foreignText":"火车比飞机慢得多。","english":"The train is much slower than the plane.","translatedVocab":"slower","targetPos":"adjective"},
    {"foreignText":"老师，请说慢一点。","english":"Teacher, please speak a little more slowly.","translatedVocab":"slowly","targetPos":"adjective"},
])

# 36 慢慢
simple("4e88b6c3bf1bfc4b", [
    {"foreignText":"请慢慢说，我没听清楚。","english":"Please speak slowly, I didn't hear clearly.","translatedVocab":"slowly","targetPos":"adverb"},
    {"foreignText":"天色慢慢暗了下来。","english":"The sky gradually grew dark.","translatedVocab":"gradually","targetPos":"adverb"},
    {"foreignText":"伤口会慢慢愈合的。","english":"The wound will slowly heal.","translatedVocab":"slowly","targetPos":"adverb"},
])

# 37 怀孕
simple("686485ed55b6884e", [
    {"foreignText":"她怀孕三个月了。","english":"She has been pregnant for three months.","translatedVocab":"pregnant","targetPos":"verb"},
    {"foreignText":"医生告诉她已经怀孕了。","english":"The doctor told her that she was already pregnant.","translatedVocab":"pregnant","targetPos":"verb"},
    {"foreignText":"你姐姐怀孕了吗？","english":"Is your older sister pregnant?","translatedVocab":"pregnant","targetPos":"verb"},
])

# 38 成 multi-sense
simple("22d94adbe4874713", [
    {"foreignText":"你明天来找我，成吗？","english":"Will it be all right if you come find me tomorrow?","translatedVocab":"all right","sense":"all right, OK","targetPos":"adjective"},
    {"foreignText":"她长大后成了一名医生。","english":"After growing up, she became a doctor.","translatedVocab":"became","sense":"to become, turn into","targetPos":"verb"},
    {"foreignText":"这件事能不能成，还不好说。","english":"Whether this matter will succeed or not is still uncertain.","translatedVocab":"succeed","sense":"to succeed, accomplish","targetPos":"verb"},
])

# 39 成事
simple("afd5fb277918d6fa", [
    {"foreignText":"没有团队的支持，这个计划很难成事。","english":"Without the team's support, this plan will have a hard time succeeding.","translatedVocab":"succeeding","targetPos":"verb"},
    {"foreignText":"谋事在人，成事在天。","english":"Man proposes, but success is up to Heaven.","translatedVocab":"success","targetPos":"verb"},
    {"foreignText":"他做事踏实，总能成事。","english":"He's down-to-earth in his work and always gets things done.","translatedVocab":"gets things done","targetPos":"verb"},
])

# 40 成交
simple("08473bb053654909", [
    {"foreignText":"这套房子昨天成交了。","english":"The deal on this house closed yesterday.","translatedVocab":"closed","targetPos":"verb"},
    {"foreignText":"双方经过谈判，终于成交。","english":"After negotiations, the two sides finally reached a deal.","translatedVocab":"reached a deal","targetPos":"verb"},
    {"foreignText":"这幅画以百万高价成交。","english":"This painting sold for a high price of a million.","translatedVocab":"sold","targetPos":"verb"},
])

# 41 成人 multi-sense
simple("d42992ece7af576e", [
    {"foreignText":"这部电影只适合成人观看。","english":"This movie is only suitable for adults to watch.","translatedVocab":"adults","sense":"an adult","targetPos":"noun"},
    {"foreignText":"他已经成人，可以自己做决定了。","english":"He has already reached adulthood and can make his own decisions.","translatedVocab":"reached adulthood","sense":"to reach adulthood","targetPos":"verb"},
    {"foreignText":"成人和儿童的票价不一样。","english":"The ticket price for adults and children is different.","translatedVocab":"adults","sense":"an adult","targetPos":"noun"},
])

# 42 成全 multi-sense
simple("d6439438eab0a570", [
    {"foreignText":"父母最终成全了他们的婚事。","english":"In the end, the parents helped fulfill their wish to marry.","translatedVocab":"helped fulfill","sense":"to help someone fulfil their aim","targetPos":"verb"},
    {"foreignText":"这些细节的完善，成全了整部作品的完整性。","english":"The refinement of these details rounded off the completeness of the whole work.","translatedVocab":"rounded off","sense":"to make complete","targetPos":"verb"},
    {"foreignText":"我们应该学会成全别人的幸福。","english":"We should learn to help fulfill others' happiness.","translatedVocab":"help fulfill","sense":"to help someone fulfil their aim","targetPos":"verb"},
])

# 43 成分 multi-sense
simple("2a69e1b6cb2482bb", [
    {"foreignText":"这款面霜含有天然成分。","english":"This face cream contains natural ingredients.","translatedVocab":"ingredients","sense":"ingredient, component","targetPos":"noun"},
    {"foreignText":"那个年代，家庭成分会影响一个人的前途。","english":"In that era, one's class background could affect a person's future.","translatedVocab":"class background","sense":"class background (dated)","targetPos":"noun"},
    {"foreignText":"请仔细阅读产品成分表。","english":"Please carefully read the product's ingredient list.","translatedVocab":"ingredient","sense":"ingredient, component","targetPos":"noun"},
])

# 44 成化
simple("11749fc62ef5c0d1", [
    {"foreignText":"这只花瓶产自成化年间。","english":"This vase was produced during the Chenghua reign.","translatedVocab":"the Chenghua reign","targetPos":"noun"},
    {"foreignText":"成化年间，瓷器工艺达到了很高的水平。","english":"During the Chenghua reign, porcelain craftsmanship reached a very high level.","translatedVocab":"the Chenghua reign","targetPos":"noun"},
    {"foreignText":"专家鉴定这件瓷器属于成化时期。","english":"Experts identified this piece of porcelain as belonging to the Chenghua period.","translatedVocab":"the Chenghua period","targetPos":"noun"},
])

# 45 成千
simple("e6b720aa52014ad7", [
    {"foreignText":"成千的观众涌入了体育场。","english":"Thousands of spectators poured into the stadium.","translatedVocab":"Thousands","targetPos":"numeral"},
    {"foreignText":"这场演唱会吸引了成千歌迷前来。","english":"This concert attracted thousands of fans to come.","translatedVocab":"thousands","targetPos":"numeral"},
    {"foreignText":"灾区收到了成千件捐赠物资。","english":"The disaster area received thousands of donated items.","translatedVocab":"thousands","targetPos":"numeral"},
])

# 46 成千上万
simple("2d28337dfe3908f2", [
    {"foreignText":"成千上万的人参加了这次游行。","english":"Untold numbers of people took part in this march.","translatedVocab":"Untold numbers","targetPos":"numeral"},
    {"foreignText":"这款游戏拥有成千上万的忠实玩家。","english":"This game has countless loyal players.","translatedVocab":"countless","targetPos":"numeral"},
    {"foreignText":"地震造成成千上万的人无家可归。","english":"The earthquake left countless people homeless.","translatedVocab":"countless","targetPos":"numeral"},
])

# 47 成反比
simple("7baeddb73e2f6455", [
    {"foreignText":"价格和销量往往成反比。","english":"Price and sales volume often vary inversely.","translatedVocab":"vary inversely","targetPos":"verb"},
    {"foreignText":"速度和精确度有时成反比。","english":"Speed and accuracy sometimes vary inversely.","translatedVocab":"vary inversely","targetPos":"verb"},
    {"foreignText":"他的努力和成绩似乎并不成反比。","english":"His effort and grades don't seem to vary inversely.","translatedVocab":"vary inversely","targetPos":"verb"},
])

# 48 成名
simple("082fa2b2633fa294", [
    {"foreignText":"她凭借这部电影一举成名。","english":"She became famous overnight thanks to this film.","translatedVocab":"became famous","targetPos":"verb"},
    {"foreignText":"他很早就在乐坛成名了。","english":"He made his name in the music scene very early on.","translatedVocab":"made his name","targetPos":"verb"},
    {"foreignText":"一夜成名之后，他的生活彻底变了。","english":"After becoming famous overnight, his life completely changed.","translatedVocab":"becoming famous","targetPos":"verb"},
])

# 49 成名作
simple("d54c298eea4c8b14", [
    {"foreignText":"这部小说是他的成名作。","english":"This novel is his breakout work.","translatedVocab":"breakout work","targetPos":"noun"},
    {"foreignText":"《大红灯笼高高挂》是张艺谋的成名作之一。","english":"\"Raise the Red Lantern\" is one of Zhang Yimou's breakout works.","translatedVocab":"breakout works","targetPos":"noun"},
    {"foreignText":"她的成名作至今仍被广泛传唱。","english":"Her breakout work is still widely sung today.","translatedVocab":"breakout work","targetPos":"noun"},
])

# 50 成员
simple("4fcd59afb94fa2c8", [
    {"foreignText":"我们团队一共有八名成员。","english":"Our team has a total of eight members.","translatedVocab":"members","targetPos":"noun"},
    {"foreignText":"他是这个乐队的核心成员。","english":"He is a core member of this band.","translatedVocab":"member","targetPos":"noun"},
    {"foreignText":"家庭成员之间应该互相理解。","english":"Family members should understand each other.","translatedVocab":"members","targetPos":"noun"},
])

# Build the output in the exact order/promptIds present in oracle-prompts.jsonl
lines = open("server/logs/oracle-prompts.jsonl").readlines()
out = []
missing = []
for l in lines:
    d = json.loads(l)
    pid = d["promptId"]
    if pid not in answers:
        missing.append(pid)
        continue
    out.append(json.dumps({"promptId": pid, "text": json.dumps(answers[pid], ensure_ascii=False)}, ensure_ascii=False))

if missing:
    print("MISSING PROMPT IDS:", missing)
else:
    with open("server/logs/oracle-answers.jsonl", "w") as f:
        f.write("\n".join(out) + "\n")
    print("Wrote", len(out), "answers")
