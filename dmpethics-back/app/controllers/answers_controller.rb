class AnswersController < ApplicationController
  include AnswersHelper
  before_action :set_answer, only: [:show, :update, :destroy]
  # GET /answers
  def index
    @answers = Answer.all
    render json: @answers
  end

  # GET /answers/1
  def show
    recommendations = Array.new
    topics = Array(Answer.find(params['id']).topics)
    if topics.present?
      # Recommendation system: find all studies that share at least $ratiolimit topics
      studies = Answer.where.not(id: params['id'])
      topicarray = parse_topics(topics)
      studies.each do |study|
        studyarray = parse_topics(Array(study.topics))
        next if studyarray.empty?
        intersection = topicarray & studyarray
        ratio = intersection.size.to_f / studyarray.size
        if ratio > 0.4
            recommendations.push(study.id)
        end
      end
    end
    render json:{
      status: 200,
      study: @answer,
      title: Answer.find(params['id']).title,
      recommendations: recommendations
    }
  end


  # POST /answers
  def create
    @answer = Answer.new(answer_params)
    write_metadata(answer_params, nil)
    if @answer.save
      render json: @answer, status: :created, location: @answer
    else
      render json: @answer.errors, status: :unprocessable_entity
    end
  end

  # PATCH/PUT /answers/1
  def update
    questionnaire = Answer.find(params['id']).data
    write_metadata(answer_params, questionnaire)
    if @answer.update(answer_params)
      render json: @answer
    else
      render json: @answer.errors, status: :unprocessable_entity
    end
  end

  # DELETE /answers/1
  def destroy
    @answer.destroy
  end

  private
    # Use callbacks to share common setup or constraints between actions.
    def set_answer
      @answer = Answer.find(params[:id])
    end

    # Only allow a trusted parameter "white list" through.
    def parse_topics(topics)
      topics.flat_map { |topic| topic.to_s.split(',') }
            .map(&:strip)
            .reject(&:empty?)
    end

    def answer_params
      params.require(:answer).permit(:id, :study, :title, :data, :pid, :country, :institutions, :authors, :ethics, :description, :status, :topics => [])
    end
end


