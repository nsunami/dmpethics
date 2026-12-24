module SmwapiHelper
  DEFAULT_SMW_API_URL = "http://localhost:8080/smw/api.php".freeze
  DEFAULT_SMW_BOT_USERNAME = "Verena@editbot".freeze
  DEFAULT_SMW_BOT_PASSWORD = "dmpethicslocaldevbotpassword2026".freeze

  def add_study(id="", title="", country="", institution="", description="", authors="", pid="", topics="", ethics="", status="")
    topics_value = topics.respond_to?(:join) ? topics.join(',') : topics
    smw_client.create_page "#{id}", "{{Study
  |StudyTitle=#{title}
  |PID=#{pid}
  |Authors=#{authors}
  |ExecutedAtInstitution=#{institution}
  |Country=#{country}
  |Keywords=#{topics_value}
  |EthicsFactors=#{ethics}
  |Status=#{status}
  |Description=#{description}
}}"
  end

  def delete_study(id)
    smw_client.delete_page "#{id}", "Original author deleted study"
  end

  def getExistingData(id)
    response = smw_client.action(
      :query,
      titles: id.to_s,
      prop: 'revisions',
      rvprop: 'content',
      rvslots: 'main'
    )
    pages = response.data['pages'] || {}
    page = pages.values.first
    return nil if page.nil? || page.key?('missing')
    page.dig('revisions', 0, 'slots', 'main', '*')
  end

  private

  def smw_client
    client = MediawikiApi::Client.new ENV.fetch("SMW_API_URL", DEFAULT_SMW_API_URL)
    client.log_in(
      ENV.fetch("SMW_BOT_USERNAME", DEFAULT_SMW_BOT_USERNAME),
      ENV.fetch("SMW_BOT_PASSWORD", DEFAULT_SMW_BOT_PASSWORD)
    )
    client
  end
end
