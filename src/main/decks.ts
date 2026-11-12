import type { VocabDeck } from './store'
import type { VocabWord } from './scheduler'

type Entry = [word: string, phonetic: string, meaning: string, example: string]

const core: Entry[] = [
  ['abandon', '/əˈbændən/', '放弃；抛弃', 'He abandoned the plan.'],
  ['adapt', '/əˈdæpt/', '适应；改编', 'Animals adapt to their environment.'],
  ['brief', '/briːf/', '简短的；短暂的', 'The meeting was brief.'],
  ['clarify', '/ˈklærəfaɪ/', '澄清；阐明', 'Could you clarify your question?'],
  ['durable', '/ˈdjʊərəbl/', '耐用的', 'This material is durable.'],
  ['efficient', '/ɪˈfɪʃnt/', '高效的', 'The new process is more efficient.'],
  ['frequent', '/ˈfriːkwənt/', '频繁的', 'He is a frequent visitor.'],
  ['genuine', '/ˈdʒenjuɪn/', '真正的；真诚的', 'She gave a genuine smile.'],
  ['hesitate', '/ˈhezɪteɪt/', '犹豫', 'Do not hesitate to ask for help.'],
  ['maintain', '/meɪnˈteɪn/', '维持；保养', 'Exercise helps maintain health.']
]

const postgraduate: Entry[] = [
  ['accommodate', '/əˈkɒmədeɪt/', '容纳；适应', 'The hotel can accommodate 200 guests.'],
  ['advocate', '/ˈædvəkeɪt/', '提倡；拥护', 'Many experts advocate a balanced diet.'],
  ['allocate', '/ˈæləkeɪt/', '分配；拨给', 'We need to allocate more time to study.'],
  ['ambiguous', '/æmˈbɪɡjuəs/', '模棱两可的', 'The answer is ambiguous.'],
  ['compensate', '/ˈkɒmpenseɪt/', '补偿；弥补', 'Nothing can compensate for lost time.'],
  ['constrain', '/kənˈstreɪn/', '限制；约束', 'Budget constraints delayed the project.'],
  ['contradict', '/ˌkɒntrəˈdɪkt/', '反驳；与矛盾', 'The evidence contradicts his claim.'],
  ['derive', '/dɪˈraɪv/', '获得；源于', 'The word is derived from Latin.'],
  ['diminish', '/dɪˈmɪnɪʃ/', '减少；削弱', 'His influence began to diminish.'],
  ['elaborate', '/ɪˈlæbərət/', '详尽的；阐述', 'She gave an elaborate explanation.'],
  ['empirical', '/ɪmˈpɪrɪkl/', '经验主义的；实证的', 'The study is based on empirical data.'],
  ['equivalent', '/ɪˈkwɪvələnt/', '等价的；相等物', 'Eight kilometers is roughly equivalent to five miles.'],
  ['explicit', '/ɪkˈsplɪsɪt/', '明确的；直率的', 'The instructions are explicit.'],
  ['facilitate', '/fəˈsɪlɪteɪt/', '促进；使便利', 'The app facilitates communication.'],
  ['fundamental', '/ˌfʌndəˈmentl/', '根本的；基础的', 'Trust is fundamental to teamwork.'],
  ['inhibit', '/ɪnˈhɪbɪt/', '抑制；阻碍', 'Fear can inhibit creativity.'],
  ['integral', '/ˈɪntɪɡrəl/', '不可或缺的；完整的', 'Sleep is integral to good health.'],
  ['legitimate', '/lɪˈdʒɪtɪmət/', '合法的；合理的', 'That is a legitimate concern.'],
  ['preliminary', '/prɪˈlɪmɪnəri/', '初步的', 'The preliminary results are promising.'],
  ['subsequent', '/ˈsʌbsɪkwənt/', '随后的', 'Subsequent studies confirmed the finding.']
]

const ielts: Entry[] = [
  ['allocate', '/ˈæləkeɪt/', '分配；分派', 'The city allocated funds for transport.'],
  ['biodiversity', '/ˌbaɪəʊdaɪˈvɜːsəti/', '生物多样性', 'The forest has rich biodiversity.'],
  ['congestion', '/kənˈdʒestʃən/', '拥堵；堵塞', 'Traffic congestion is a serious problem.'],
  ['conventional', '/kənˈvenʃənl/', '传统的；惯例的', 'They rejected conventional methods.'],
  ['devastate', '/ˈdevəsteɪt/', '摧毁；使震惊', 'The storm devastated the coast.'],
  ['emission', '/ɪˈmɪʃn/', '排放；发行', 'We must reduce carbon emissions.'],
  ['expenditure', '/ɪkˈspendɪtʃə/', '支出；花费', 'Public expenditure has increased.'],
  ['fluctuate', '/ˈflʌktʃueɪt/', '波动；涨落', 'Prices fluctuate throughout the year.'],
  ['infrastructure', '/ˈɪnfrəstrʌktʃə/', '基础设施', 'The country needs better infrastructure.'],
  ['inevitable', '/ɪnˈevɪtəbl/', '不可避免的', 'Some change is inevitable.'],
  ['mitigate', '/ˈmɪtɪɡeɪt/', '减轻；缓和', 'Trees help mitigate urban heat.'],
  ['offspring', '/ˈɒfsprɪŋ/', '后代；子女', 'The birds protect their offspring.'],
  ['perspective', '/pəˈspektɪv/', '观点；视角', 'Travel changed her perspective.'],
  ['proportion', '/prəˈpɔːʃn/', '比例；部分', 'A large proportion of students commute.'],
  ['renewable', '/rɪˈnjuːəbl/', '可再生的', 'Solar power is renewable energy.'],
  ['resilient', '/rɪˈzɪliənt/', '有韧性的；能复原的', 'Children are often remarkably resilient.'],
  ['scarce', '/skeəs/', '稀缺的', 'Clean water is scarce in the region.'],
  ['sustainable', '/səˈsteɪnəbl/', '可持续的', 'We need sustainable development.'],
  ['territory', '/ˈterətri/', '领土；领域', 'The animal marks its territory.'],
  ['urbanization', '/ˌɜːbənaɪˈzeɪʃn/', '城市化', 'Rapid urbanization changes communities.']
]

const cet4: Entry[] = [
  ['approach', '/əˈprəʊtʃ/', '接近；方法', 'We need a new approach.'],
  ['benefit', '/ˈbenɪfɪt/', '益处；受益', 'Reading benefits your concentration.'],
  ['capture', '/ˈkæptʃə/', '捕获；记录', 'The photo captures the mood.'],
  ['debate', '/dɪˈbeɪt/', '辩论；争论', 'The issue sparked a lively debate.'],
  ['despite', '/dɪˈspaɪt/', '尽管', 'Despite the rain, we went out.'],
  ['distribute', '/dɪˈstrɪbjuːt/', '分发；分布', 'Volunteers distribute food weekly.'],
  ['enhance', '/ɪnˈhɑːns/', '提高；增强', 'Music can enhance the experience.'],
  ['eventually', '/ɪˈventʃuəli/', '最终', 'She eventually found a solution.'],
  ['expand', '/ɪkˈspænd/', '扩大；扩展', 'The company plans to expand abroad.'],
  ['factor', '/ˈfæktə/', '因素', 'Cost is an important factor.'],
  ['generate', '/ˈdʒenəreɪt/', '产生；发电', 'The panels generate electricity.'],
  ['indicate', '/ˈɪndɪkeɪt/', '表明；指出', 'The results indicate progress.'],
  ['interpret', '/ɪnˈtɜːprɪt/', '解释；口译', 'How do you interpret this sentence?'],
  ['obtain', '/əbˈteɪn/', '获得', 'You need permission to obtain the file.'],
  ['participate', '/pɑːˈtɪsɪpeɪt/', '参加', 'Everyone can participate in the event.'],
  ['precise', '/prɪˈsaɪs/', '精确的', 'Please give me a precise address.'],
  ['relevant', '/ˈreləvənt/', '相关的', 'Include only relevant details.'],
  ['significant', '/sɪɡˈnɪfɪkənt/', '重要的；显著的', 'The change is significant.'],
  ['transform', '/trænsˈfɔːm/', '改变；转变', 'Technology transformed the industry.'],
  ['vary', '/ˈveəri/', '变化；不同', 'Results may vary by age.']
]

function toWords(deckId: string, entries: Entry[]): VocabWord[] {
  return entries.map(([word, phonetic, meaning, example], index) => ({
    id: `${deckId}-${word}-${index}`, word, phonetic, meaning, example,
    reviewCount: 0, knownCount: 0, mistakeCount: 0, lastMistakeAt: 0, nextReviewAt: 0, mastery: 'new'
  }))
}

export function createBuiltinDecks(): VocabDeck[] {
  return [
    { id: 'core', name: '内置示例词库', kind: 'builtin', words: toWords('core', core) },
    { id: 'postgraduate', name: '考研核心词汇（基础版）', kind: 'builtin', words: toWords('postgraduate', postgraduate) },
    { id: 'ielts', name: '雅思核心词汇（基础版）', kind: 'builtin', words: toWords('ielts', ielts) },
    { id: 'cet4', name: '大学英语四级（基础版）', kind: 'builtin', words: toWords('cet4', cet4) }
  ]
}
